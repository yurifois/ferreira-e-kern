window.siteOk = true;
document.documentElement.classList.add('js');

const header = document.getElementById('header');
const botao = document.getElementById('menu-botao');
const menu = document.getElementById('menu');
const brasao = document.getElementById('hero-brasao');
const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
const telaGrande = window.matchMedia('(min-width: 1025px) and (pointer: fine)');

// Cabeçalho que encolhe e parallax leve do brasão (só no computador)
let agendado = false;
const aoRolar = () => {
    agendado = false;
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 50);
    const parallax = telaGrande.matches && !semMovimento.matches;
    if (!parallax) brasao.style.transform = '';
    else if (y < window.innerHeight) brasao.style.transform = `translateY(${(y * 0.12).toFixed(1)}px)`;
};
window.addEventListener('scroll', () => {
    if (!agendado) {
        agendado = true;
        requestAnimationFrame(aoRolar);
    }
}, { passive: true });
aoRolar();

// Entradas ao rolar
const alvos = document.querySelectorAll('.reveal-up, .encontro');
if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver((itens) => {
        itens.forEach((item) => {
            if (!item.isIntersecting) return;
            item.target.classList.add('active');
            observador.unobserve(item.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    alvos.forEach((el) => observador.observe(el));
} else {
    alvos.forEach((el) => el.classList.add('active'));
}

// Menu do celular
const fundo = [document.querySelector('main'), document.getElementById('footer')];
const abrirMenu = (abrir) => {
    header.classList.toggle('menu-aberto', abrir);
    document.body.classList.toggle('travado', abrir);
    botao.setAttribute('aria-expanded', String(abrir));
    botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    fundo.forEach((el) => { el.inert = abrir; });
};
const aberto = () => header.classList.contains('menu-aberto');

botao.addEventListener('click', () => {
    abrirMenu(!aberto());
    if (aberto()) menu.querySelector('a').focus({ preventScroll: true });
});
header.addEventListener('click', (e) => {
    if (aberto() && e.target.closest('a')) abrirMenu(false);
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberto()) {
        abrirMenu(false);
        botao.focus();
    }
});
window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
    if (e.matches && aberto()) abrirMenu(false);
});

// Balança 3D: carregada depois da página, só com movimento liberado
if (!semMovimento.matches) {
    const carregar = () => import('./balanca3d.js').then((m) => m.iniciarBalanca()).catch(() => {});
    if (document.readyState === 'complete') carregar();
    else window.addEventListener('load', carregar);
}
