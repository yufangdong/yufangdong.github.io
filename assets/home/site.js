'use strict';
const root = document.documentElement;
const langButton = document.querySelector('#language');
function setLanguage(lang) {
  root.lang = lang === 'zh' ? 'zh' : 'en';
  langButton.lastElementChild.textContent = root.lang === 'zh' ? 'English' : '中文';
  document.title = root.lang === 'zh' ? '董玉芳 Yufang Dong · 生物医学人工智能' : 'Yufang Dong 董玉芳 · Biomedical AI';
}
try { setLanguage(localStorage.getItem('language')); } catch { setLanguage('en'); }
langButton.hidden = false;
langButton.onclick = () => {
  setLanguage(root.lang === 'zh' ? 'en' : 'zh');
  try { localStorage.setItem('language', root.lang); } catch { /* storage may be disabled */ }
  highlight();
};
const links = [...document.querySelectorAll('.links a')];
function highlight() {
  const nearEnd = window.scrollY + innerHeight >= root.scrollHeight - 3;
  const current = nearEnd ? links[2] : links.filter(link => document.querySelector(link.hash).getBoundingClientRect().top <= 115).pop();
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlight, {passive: true});
window.addEventListener('resize', highlight);
highlight();
