// Balança em 3D que sai do brasão e viaja pela página conforme a rolagem.
// Cada parada é um elemento [data-parada] no HTML. Sem WebGL ou com
// "movimento reduzido", as paradas mostram a balança desenhada (SVG).
import {
    ACESFilmicToneMapping, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide,
    Group, InstancedMesh, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, PerspectiveCamera,
    PMREMGenerator, Scene, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ALTURA = 2.5; // altura do modelo, em unidades 3D
const EIXO_Y = 0.71;
const BRACO = 0.9;

function criarBalanca() {
    const ouro = new MeshStandardMaterial({ color: 0xe0ad52, metalness: 1, roughness: 0.27, envMapIntensity: 1.25 });
    const ouroDentro = new MeshStandardMaterial({ color: 0xc8923c, metalness: 1, roughness: 0.42, side: DoubleSide });
    const raiz = new Group();
    const torno = (pts, mat = ouro, seg = 72) =>
        new Mesh(new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg), mat);

    // Base em degraus, coluna torneada e ponteira
    raiz.add(torno([
        [0, -1.25], [0.64, -1.25], [0.66, -1.23], [0.66, -1.18], [0.63, -1.16], [0.5, -1.15], [0.48, -1.12],
        [0.47, -1.08], [0.36, -1.05], [0.27, -1.0], [0.19, -0.93], [0.13, -0.86], [0.15, -0.83], [0.15, -0.8],
        [0.1, -0.77], [0.075, -0.7], [0.07, -0.3], [0.06, 0.2], [0.055, 0.42], [0.09, 0.45], [0.09, 0.48],
        [0.055, 0.51], [0.06, 0.6], [0.1, 0.65], [0.115, 0.71], [0.1, 0.77], [0.055, 0.82], [0.045, 0.86],
        [0.08, 0.89], [0.045, 0.92], [0.075, 0.99], [0.085, 1.04], [0.06, 1.13], [0.02, 1.22], [0, 1.25],
    ]));

    // Travessão em curva, afinando nas pontas
    const travessao = new Group();
    travessao.position.y = EIXO_Y;
    [-1, 1].forEach((lado) => {
        const curva = new CatmullRomCurve3([
            [0, 0], [0.14, 0.075], [0.3, 0.1], [0.48, 0.055], [0.66, -0.02], [0.8, -0.035], [BRACO, 0.02],
        ].map(([x, y]) => new Vector3(x * lado, y, 0)));
        const geo = new TubeGeometry(curva, 60, 0.052, 16);
        const pos = geo.attributes.position;
        const centro = new Vector3();
        const v = new Vector3();
        for (let i = 0; i <= 60; i++) {
            curva.getPointAt(i / 60, centro);
            const r = 1.15 - 0.6 * (i / 60);
            for (let j = 0; j <= 16; j++) {
                const k = i * 17 + j;
                v.fromBufferAttribute(pos, k).sub(centro).multiplyScalar(r).add(centro);
                pos.setXYZ(k, v.x, v.y, v.z);
            }
        }
        geo.computeVertexNormals();
        travessao.add(new Mesh(geo, ouro));
        const ponta = new Mesh(new SphereGeometry(0.052, 24, 18), ouro);
        ponta.position.set((BRACO + 0.015) * lado, 0.035, 0);
        travessao.add(ponta);
    });
    const pino = new Mesh(new CylinderGeometry(0.05, 0.05, 0.3, 32), ouro);
    pino.rotation.x = Math.PI / 2;
    travessao.add(pino);
    raiz.add(travessao);

    // Pratos com três correntes de elos
    const elo = new TorusGeometry(0.02, 0.0055, 8, 14);
    const molde = new Object3D();
    const pratos = [-1, 1].map((lado) => {
        const g = new Group();
        const R = 0.43;
        const Y = -0.98;
        g.add(torno([
            [0, Y - 0.2], [0.12, Y - 0.192], [0.24, Y - 0.16], [0.35, Y - 0.095], [0.42, Y - 0.02], [R, Y],
            [R - 0.012, Y + 0.004], [0.4, Y - 0.02], [0.33, Y - 0.085], [0.22, Y - 0.145], [0.1, Y - 0.176], [0, Y - 0.18],
        ], ouroDentro));
        const borda = new Mesh(new TorusGeometry(R, 0.013, 12, 72), ouro);
        borda.rotation.x = Math.PI / 2;
        borda.position.y = Y;
        g.add(borda);
        const gancho = new Mesh(new TorusGeometry(0.035, 0.009, 10, 24), ouro);
        gancho.position.y = -0.045;
        g.add(gancho);

        const N = 34;
        const elos = new InstancedMesh(elo, ouro, N * 3);
        const topo = new Vector3(0, -0.08, 0);
        for (let c = 0; c < 3; c++) {
            const a = Math.PI / 2 + (c * Math.PI * 2) / 3;
            const pe = new Vector3(Math.cos(a) * R, Y, Math.sin(a) * R);
            for (let i = 0; i < N; i++) {
                molde.position.lerpVectors(topo, pe, (i + 0.5) / N);
                molde.up.set(0, 0, 1);
                molde.lookAt(pe);
                molde.rotateY(Math.PI / 2);
                molde.rotateX((i % 2) * (Math.PI / 2));
                molde.scale.set(1, 0.8, 1);
                molde.updateMatrix();
                elos.setMatrixAt(c * N + i, molde.matrix);
            }
        }
        g.add(elos);
        raiz.add(g);
        return { g, lado };
    });

    const inclinar = (ang, balanco) => {
        travessao.rotation.z = ang;
        pratos.forEach(({ g, lado }) => {
            g.position.set(Math.cos(ang) * BRACO * lado, EIXO_Y + Math.sin(ang) * BRACO * lado, 0);
            g.rotation.z = balanco;
        });
    };
    inclinar(0, 0);
    return { raiz, inclinar };
}

export function iniciarBalanca() {
    const tela = document.createElement('canvas');
    tela.className = 'balanca-3d';
    tela.setAttribute('aria-hidden', 'true');
    const renderer = new WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const cena = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    pmrem.dispose();
    const quente = new DirectionalLight(new Color(0xffe2ad), 2.6);
    quente.position.set(-3, 4, 5);
    const fria = new DirectionalLight(new Color(0x7fa8e0), 1.6);
    fria.position.set(4, 1, -3);
    cena.add(quente, fria);

    const { raiz, inclinar } = criarBalanca();
    cena.add(raiz);
    const FOV = 18;
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);

    document.body.prepend(tela);
    document.documentElement.classList.add('com-3d');

    const origem = document.querySelector('.balanca-sai');
    const campo = document.querySelector('.campo');
    const paradas = [...document.querySelectorAll('[data-parada]')];
    // Giro acumulado em cada parada: uma volta inteira por viagem
    const giros = [0, Math.PI * 2, Math.PI * 2 + 0.45, Math.PI * 4 - 0.42, Math.PI * 4];

    let L = 0;
    let H = 0;
    let trechos = [];
    const medir = () => {
        L = tela.clientWidth;
        H = tela.clientHeight;
        const estreita = L < 769;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, estreita ? 2 : 1.75));
        renderer.setSize(L, H, false);
        camera.aspect = L / H;
        camera.position.z = 10;
        camera.updateProjectionMatrix();

        const y = window.scrollY;
        const vh = window.innerHeight;
        const max = document.documentElement.scrollHeight - vh;
        trechos = [{ entra: 0, sai: 24 }];
        paradas.forEach((el) => {
            const presa = el.closest('[data-presa]');
            const fixa = presa && getComputedStyle(presa).position === 'sticky';
            if (fixa) {
                const r = presa.parentElement.getBoundingClientRect();
                trechos.push({ entra: r.top + y - vh * 0.3, sai: r.bottom + y - vh * 0.75 });
            } else {
                const r = el.getBoundingClientRect();
                const c = r.top + y + r.height / 2 - vh / 2;
                trechos.push({ entra: c - vh * 0.16, sai: c + vh * 0.16 });
            }
        });
        // Garante ordem e que a última parada seja alcançada no fim da página
        const fim = trechos[trechos.length - 1];
        fim.entra = Math.min(fim.entra, max - vh * 0.12);
        for (let i = 1; i < trechos.length; i++) {
            trechos[i].entra = Math.max(trechos[i].entra, trechos[i - 1].sai + 60);
            trechos[i].sai = Math.max(trechos[i].sai, trechos[i].entra + 1);
        }
    };

    const alvo = (i) => {
        const el = i === 0 ? origem : paradas[i - 1];
        const r = el.getBoundingClientRect();
        return {
            x: r.left + r.width / 2,
            y: r.top + r.height / 2,
            t: i === 0 ? r.height / ALTURA : Math.min(r.height / ALTURA, r.width / 2.8) * 0.96,
            g: giros[i] ?? giros[giros.length - 1],
        };
    };

    let ang = 0;
    let vel = 0;
    let balanco = 0;
    let mira = 0;
    let olhar = 0;
    let yAnterior = window.scrollY;
    let antes = 0;
    let rodando = false;
    const suave = (p) => p * p * p * (p * (p * 6 - 15) + 10);
    const mistura = (a, b, p) => a + (b - a) * p;

    const quadro = (agora) => {
        const dt = Math.min((agora - antes) / 1000 || 0.016, 0.034);
        antes = agora;
        const y = window.scrollY;
        const passo = Math.max(-90, Math.min(90, y - yAnterior));
        yAnterior = y;

        // Mola amortecida: rolar desequilibra, parar devolve o equilíbrio
        vel += passo * 0.0042 + (-15 * ang - 1.5 * vel) * dt;
        ang = Math.max(-0.26, Math.min(0.26, ang + vel * dt));
        balanco += (-vel * 0.09 - balanco) * Math.min(1, dt * 6);
        olhar += (mira - olhar) * Math.min(1, dt * 3);

        let i = 0;
        while (i < trechos.length - 1 && y >= trechos[i + 1].entra) i++;
        const a = alvo(i);
        let p = 0;
        let b = a;
        if (i < trechos.length - 1 && y > trechos[i].sai) {
            p = suave(Math.min(1, (y - trechos[i].sai) / (trechos[i + 1].entra - trechos[i].sai)));
            b = alvo(i + 1);
        }
        const px = mistura(a.x, b.x, p);
        const py = mistura(a.y, b.y, p);
        const escala = mistura(a.t, b.t, p);
        const viagem = Math.sin(Math.PI * p);

        const porPx = (2 * Math.tan((FOV * Math.PI) / 360) * camera.position.z) / H;
        raiz.position.set((px - L / 2) * porPx, (H / 2 - py) * porPx, 0);
        raiz.scale.setScalar(escala * porPx);
        raiz.rotation.y = mistura(a.g, b.g, p) + olhar * 0.35;
        raiz.rotation.x = 0.06;
        inclinar(ang, balanco);

        // A balança do brasão dá lugar à 3D nos primeiros pixels de rolagem
        const saida = Math.max(0, Math.min(1, y / 40));
        origem.style.opacity = 1 - saida;
        campo.style.opacity = 1 - 0.75 * saida;
        tela.style.opacity = saida * (L < 769 ? 1 - 0.75 * Math.min(1, viagem * 2.2) : 1 - 0.45 * viagem);

        renderer.render(cena, camera);

        const parada = Math.abs(ang) < 0.0008 && Math.abs(vel) < 0.002 && Math.abs(balanco) < 0.0008
            && Math.abs(mira - olhar) < 0.002 && passo === 0;
        if (parada || document.hidden) rodando = false;
        else requestAnimationFrame(quadro);
    };
    const acordar = () => {
        if (rodando) return;
        rodando = true;
        antes = performance.now();
        requestAnimationFrame(quadro);
    };

    medir();
    acordar();
    window.addEventListener('scroll', acordar, { passive: true });
    document.addEventListener('visibilitychange', acordar);
    new ResizeObserver(() => { medir(); acordar(); }).observe(document.body);
    window.addEventListener('resize', () => { medir(); acordar(); });
    if (window.matchMedia('(pointer: fine)').matches) {
        window.addEventListener('pointermove', (e) => {
            mira = (e.clientX / window.innerWidth) * 2 - 1;
            acordar();
        }, { passive: true });
        // Passar o mouse num sócio ou numa área toca de leve a balança
        document.querySelectorAll('.partner-card, .area-card').forEach((el) => {
            el.addEventListener('pointerenter', () => {
                const r = el.getBoundingClientRect();
                vel += (r.left + r.width / 2 < window.innerWidth / 2 ? 1 : -1) * 0.38;
                acordar();
            });
        });
    }
    tela.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        document.documentElement.classList.remove('com-3d');
        origem.style.opacity = '';
        campo.style.opacity = '';
        tela.remove();
    });
}
