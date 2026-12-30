// The menu's manners: arrows on either side of every choice, and the help line along the bottom.
{
const wrap = s => { // <select> => left arrow, the choice, right arrow
  const box = document.createElement('span'), go = d => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.onclick = e => { e.preventDefault(); const o = [...s.options]; let i = s.selectedIndex + d; while (o[i]?.disabled) i += d; if (!o[i]) return; s.selectedIndex = i; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }; return b; };
  box.className = 'pick'; s.replaceWith(box); box.append(go(-1), s, go(1));
};
window.pickWrap = wrap; document.querySelectorAll('.set select:not(#mMode), .f select').forEach(wrap);
for (const bar of document.querySelectorAll('.bar')) { const line = bar.querySelector('.hint'), page = bar.parentElement, say = e => { const h = e.target.closest?.('[data-hint]'); line.textContent = h ? h.dataset.hint : line.dataset.rest; }; page.addEventListener('pointerover', e => e.pointerType !== 'touch' && say(e)); page.addEventListener('focusin', say); new ResizeObserver(() => bar.offsetHeight && document.documentElement.style.setProperty('--barh', bar.offsetHeight + 'px')).observe(bar); }
}
