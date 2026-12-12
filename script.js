'use strict';
// CTA placeholder: trocar href="#" pelo checkout Hotmart quando publicado.
document.querySelectorAll('a.cta[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
