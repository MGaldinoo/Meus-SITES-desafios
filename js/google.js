// Dados para o Google: descreve a loja e o cardápio no formato schema.org, a partir do config.js.
// Assim o preço que o buscador lê é sempre o mesmo que aparece na página.

(() => {
  const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pagina = location.origin + location.pathname;
  const prato = (p) => ({
    '@type': 'MenuItem',
    name: p.nome,
    ...(p.desc && { description: p.desc }),
    image: pagina + FOTO(p.id),
    offers: { '@type': 'Offer', price: p.preco.toFixed(2), priceCurrency: 'BRL', availability: `https://schema.org/${p.esgotado ? 'SoldOut' : 'InStock'}` },
  });

  const loja = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: LOJA.nome,
    url: pagina,
    logo: pagina + 'fotos/logo.webp',
    image: pagina + 'fotos/capa.jpg',
    servesCuisine: ['Brasileira', 'Marmita'],
    ...(LOJA.whatsapp && { telephone: '+' + LOJA.whatsapp }),
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Jaboatão dos Guararapes',
      addressRegion: 'PE',
      addressCountry: 'BR',
    },
    areaServed: LOJA.local,
    ...(LOJA.instagram && { sameAs: [`https://www.instagram.com/${LOJA.instagram}/`] }),
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: LOJA.dias.map((dia) => DIAS[dia]),
      opens: LOJA.abre,
      closes: LOJA.fecha,
    },
    hasMenu: {
      '@type': 'Menu',
      hasMenuSection: CARDAPIO.map((c) => ({
        '@type': 'MenuSection',
        name: c.nome,
        hasMenuItem: c.itens.map(prato),
      })),
    },
  };

  const etiqueta = document.createElement('script');
  etiqueta.type = 'application/ld+json';
  etiqueta.textContent = JSON.stringify(loja);
  document.head.append(etiqueta);
})();
