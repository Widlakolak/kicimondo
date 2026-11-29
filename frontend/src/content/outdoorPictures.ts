type Paths = readonly (readonly [string, string])[]
type Illustration = { label: string; paths: Paths }
const picture = (label: string, ...paths: Paths): Illustration => ({ label, paths })

const leaf = 'M4 18V10l4-5h12v7l-6 6H8l-4 3-2-1z'
const stone = 'M3 16v-4l6-7h7l5 5v6l-3 3H6z'
const oak = 'M11 3h4v3h4v4h-2v2h3v4h-5v3h-3v3h-2v-5H6v-3h2v-2H5V8h4V5h2z'
const needle = 'M3 19L19 3l2 2-5 5 5-1v2l-9 3 6-1 1 2-11 3-4 4z'
const cone = 'M10 3h4v3h3v4h3v7l-4 4H8l-4-4v-7h3V6h3z'
const acorn = 'M10 3h4v3h5l2 4v3h-3v5l-4 3h-4l-4-3v-5H3v-3l2-4h5z'
const drop = 'M12 2l8 11v5l-4 4H8l-4-4v-5z'
const birdTrack = 'M11 21v-8L4 8l-2 2 8 6v5zm1-6 9-6 1 2-9 7zm-1 0V3h2v12z'
const rabbitTrack = 'M5 3h5v8H5zm9 0h5v8h-5zM6 14h4v5H6zm8 0h4v5h-4z'
const squirrelTrack = 'M4 4h3v5H4zm4-2h3v6H8zm5 0h3v6h-3zm4 2h3v5h-3zM7 11h10v7H7z'
const wings = 'M3 5h6l3 4 3-4h6v8l-4 6h-3l-2-4-2 4H7l-4-6z'
const flower = 'M10 3h4v4h5v5h-5v9h-4v-9H5V7h5z'

function wing(label: string, transform: 'left' | 'right', color: string, marks: string) {
  const right = transform === 'right'
  return picture(label,
    [color, right ? 'M4 11l9-7h7l2 3v5l-3 2 1 4-3 3h-5l-8-7z' : 'M20 11l-9-7H4L2 7v5l3 2-1 4 3 3h5l8-7z'],
    ['#fff1bf', marks])
}

function stem(label: string, top: number, color: string) {
  return picture(label, ['#446c52', `M11 ${top + 4}h2v${17 - top}h-2zM7 16h4v2H7zm6-2h4v2h-4z`],
    [color, `M9 ${top}h6v5H9z`])
}

const ripples = (label: string, size: number) => picture(label,
  ['#367a8f', `M${12 - size} 11h${size * 2}v2h-${size * 2}zM${14 - size} 15h${size * 2 - 4}v2h-${size * 2 - 4}z`])
const sign = (label: string, marks: string) => picture(label, ['#826748', 'M2 5h20v11H2zM10 16h4v6h-4z'],
  ['#f2d698', 'M3 6h18v8H3z'], ['#684543', marks])
const tree = (label: string, canopy: string, detail: Paths[number]) => picture(label,
  ['#7c583e', 'M10 11h4v9h4v2H6v-2h4z'], ['#4a8052', canopy], detail)

export const outdoorPictures = {
  'out-apple-tree': tree('Jabłoń z jabłkami', 'M6 5h4V2h6v3h4v9h-4v3H7v-3H3V8h3z', ['#d75263', 'M7 8h3v3H7zm7-2h3v3h-3zm2 6h3v3h-3z']),
  'out-pear-tree': tree('Grusza z gruszkami', 'M9 2h7v3h3v4h2v6h-4v3H6v-3H3V9h3V5h3z', ['#f4d376', 'M7 9h2v2h2v3H6v-3h1zm8-4h2v2h2v3h-5V7h1z']),
  'out-plum-tree': tree('Śliwa ze śliwkami', 'M5 6h4V3h6v2h4v4h2v7h-4v2H6v-3H3V9h2z', ['#504777', 'M6 8h3v4H6zm6-2h3v4h-3zm5 5h3v4h-3z']),
  'out-plum': picture('Śliwka', ['#704983', 'M10 6h7l4 5-2 7-5 3H7l-4-5 2-6z'], ['#ad78b2', 'M8 10h6v3H8z'], ['#47764f', 'M13 3h7v3h-7z']),
  'out-strawberry': picture('Truskawka', ['#c3575c', 'M4 8h16v5l-5 8H9l-5-8z'], ['#537f51', 'M5 5h6l1-3 2 3h5v3H5z'],
    ['#ffdc92', 'M7 10h2v2H7zm7 2h2v2h-2zm-4 4h2v2h-2z']),
  'out-watermelon': picture('Arbuz', ['#4e8252', 'M3 6h18v8l-4 6H7l-4-6z'], ['#df7776', 'M5 8h14v5l-3 4H8l-3-4z'],
    ['#5b4750', 'M7 10h2v2H7zm4 3h2v2h-2zm4-3h2v2h-2z']),
  'out-bud': picture('Pąk jabłoni', ['#56805a', 'M11 7h2v14h-2zM6 14h5v3H6z'], ['#b96d89', 'M9 4h6v6H9z']),
  'out-apple-flower': picture('Kwiat jabłoni', ['#eb9eb5', flower], ['#f7d771', 'M10 7h4v5h-4z']),
  'out-drop': picture('Kropla', ['#427c99', drop], ['#bde2de', 'M9 10h2v7H9z']),
  'out-small-sign': sign('Tabliczka z jedną kropką', 'M11 9h2v2h-2z'),
  'out-mid-sign': sign('Tabliczka z dwiema kropkami', 'M8 9h2v2H8zm6 0h2v2h-2z'),
  'out-big-sign': sign('Tabliczka z trzema kropkami', 'M6 9h2v2H6zm5 0h2v2h-2zm5 0h2v2h-2z'),
  'out-circle': picture('Koło', ['#be6b65', 'M7 4h10l4 5v6l-4 5H7l-4-5V9z']),
  'out-square': picture('Kwadrat', ['#526a9a', 'M4 4h16v16H4z']),
  'out-triangle': picture('Trójkąt', ['#5d794d', 'M12 3l10 17H2z']),
  'out-red-flower': picture('Różowy kwiat z kropką', ['#bd6385', flower], ['#ffe5a1', 'M10 8h4v4h-4z']),
  'out-red-rose': picture('Różowy kwiat z pierścieniem', ['#ac5273', 'M6 3h12v4h3v6h-5v6H8v-6H3V7h3z'],
    ['#ffd795', 'M8 7h8v6H8zm2 2v2h4V9z']),
  'out-blue-flower': picture('Niebieski kwiat z paskiem', ['#566eac', flower], ['#faf2d9', 'M7 9h10v2H7z']),
  'out-blue-bell': picture('Niebieski dzwonek z paskami', ['#526a9e', 'M9 3h6v4h4v5h3v5H2v-5h3V7h4z'],
    ['#e4e6ee', 'M8 9h8v2H8zm-3 4h14v2H5z']),
  'out-half-bud': picture('Kwiat się otwiera', ['#668c55', 'M11 12h2v9h-2z'], ['#a36f9b', 'M5 5l7 3 7-3v9l-7 3-7-3z']),
  'out-short-stem': stem('Krótka łodyga', 12, '#ae627a'),
  'out-mid-stem': stem('Średnia łodyga', 7, '#ae627a'),
  'out-tall-stem': stem('Wysoka łodyga', 2, '#ae627a'),
  'out-dot-left': wing('Kropki po lewej', 'left', '#ab617e', 'M5 7h3v3H5zm4 7h3v3H9z'),
  'out-dot-right': wing('Kropki po prawej', 'right', '#ab617e', 'M16 7h3v3h-3zm-4 7h3v3h-3z'),
  'out-stripe-left': wing('Paski po lewej', 'left', '#5d7d9a', 'M4 9h8v2H4zm3 5h7v2H7z'),
  'out-stripe-right': wing('Paski po prawej', 'right', '#5d7d9a', 'M12 9h8v2h-8zm-2 5h7v2h-7z'),
  'out-diamond-left': wing('Romb po lewej', 'left', '#8b677e', 'M9 8l4 4-4 4-4-4z'),
  'out-diamond-right': wing('Romb po prawej', 'right', '#8b677e', 'M15 8l4 4-4 4-4-4z'),
  'out-dot-strip': sign('Szereg kropek', 'M5 8h4v4H5zm7 0h4v4h-4z'),
  'out-line-strip': sign('Szereg kresek', 'M4 9h6v2H4zm8 0h6v2h-6z'),
  'out-mix-strip': sign('Kropka i kreska na zmianę', 'M4 8h3v4H4zm5 1h4v2H9zm6-1h3v4h-3z'),
  'out-butterfly': picture('Motyl', ['#a55d91', wings], ['#4a5559', 'M11 7h2v12h-2z'], ['#f8d486', 'M6 9h3v3H6zm9 0h3v3h-3z']),
  'out-rabbit': picture('Królik Kropka', ['#a98c90', 'M6 2h4v9h4V2h4v10l3 3v5H3v-5l3-3z'],
    ['#ecc3ae', 'M7 4h2v6H7zm8 0h2v6h-2zM7 15h10v5H7z'], ['#503f52', 'M7 13h2v2H7zm8 0h2v2h-2zm-4 3h2v2h-2z']),
  'out-squirrel': picture('Wiewiórka Rudka', ['#b76647', 'M14 4h6v3h2v9l-4 5H4v-3h2v-6H3V9h2V4h3v3h3V4h2v6h2z'],
    ['#e7ab78', 'M7 12h6v6H7zm12-6h2v8h-2z'], ['#594447', 'M6 9h2v2H6zm-3 3h2v2H3z']),
  'out-hedgehog': picture('Jeż Gucio', ['#79604f', 'M5 8V5l3 2 2-4 3 3 3-3 2 4 3-2v4l2 3v6l-4 3H6v-2H3l-2-4 4-3z'],
    ['#dfb993', 'M3 15l5-4 7 6v3H6v-2H3z'], ['#514145', 'M6 14h2v2H6zm-5 1h2v2H1z']),
  'out-owl': picture('Sowa Świetlik', ['#7b655e', 'M4 4l4 3h8l4-3v8l2 4-3 5H5l-3-5 2-4z'],
    ['#e7ca9b', 'M5 9h6v6H5zm8 0h6v6h-6zM8 17h8v3H8z'], ['#503f52', 'M7 11h2v2H7zm8 0h2v2h-2z']),
  'out-bird': picture('Ptak', ['#697c9b', 'M4 10h8V6l3-3h4v3l3 2-3 2v5l-5 5H8v-4H5l-3-4z'],
    ['#c4d1d6', 'M7 11h6v5H7z'], ['#514657', 'M15 6h2v2h-2z']),
  'out-mouse': picture('Mysz', ['#a58b97', 'M5 8h4V6h4v4h3l5 5-3 3H6l-3-3H1v-4h2v2h2z'],
    ['#e3b6bd', 'M6 9h3v4H6z'], ['#504150', 'M15 12h2v2h-2z']),
  'out-rabbit-ears': picture('Długie uszy', ['#b48996', 'M5 2h5v19H5zm9 0h5v19h-5z'], ['#efc0b4', 'M7 5h2v12H7zm8 0h2v12h-2z']),
  'out-mouse-ears': picture('Okrągłe uszy', ['#a38792', 'M6 4h4l2 3v6l-3 3H5l-3-3V7zm8 0h4l4 3v6l-3 3h-4l-3-3V7z'],
    ['#e8bbc2', 'M6 7h3v6H6zm9 0h3v6h-3z']),
  'out-squirrel-ears': picture('Spiczaste uszy', ['#ab6247', 'M3 17l5-13 5 13zm9 0 5-13 5 13z'], ['#edb891', 'M6 15l2-6 2 6zm9 0 2-6 2 6z']),
  'out-bushy-tail': picture('Puszysty, zagięty ogon', ['#a65e49', 'M13 3h6l3 4v8l-5 6H4v-4l7-3V8z'], ['#dd9875', 'M17 6h3v8h-3z']),
  'out-round-tail': picture('Krótki, okrągły ogon', ['#ae9298', 'M8 8h8l4 5-3 6H7l-3-6z'], ['#edcdc3', 'M8 11h8v4H8z']),
  'out-thin-tail': picture('Cienki ogon', ['#a1778d', 'M3 15h8v-3h6V8h3V5h2v5h-3v5h-7v3H3z']),
  'out-fur': picture('Sierść', ['#906d78', 'M3 6l4 3 4-4 4 4 5-3v12l-3 3-5-3-5 3-4-3z'],
    ['#d5ab9d', 'M7 10h2v6H7zm4 0h2v7h-2zm5 0h2v6h-2z']),
  'out-quills': picture('Kolce', ['#7e6054', 'M3 18l4-12 2 8 4-11 2 11 4-9 2 13z']),
  'out-feathers': picture('Pióra', ['#637c97', 'M4 19l3-8 8-7h6v6l-7 7-9 4z'], ['#a6c2c9', 'M8 15l9-8 1 2-9 8z']),
  'out-bird-track': picture('Ptasi ślad', ['#514959', birdTrack]),
  'out-rabbit-track': picture('Ślady królika', ['#514959', rabbitTrack]),
  'out-squirrel-track': picture('Odcisk łapki', ['#514959', squirrelTrack]),
  'out-cone': picture('Szyszka', ['#845d46', cone], ['#c28f5c', 'M9 8h6v2H9zm-2 4h4v2H7zm6 0h4v2h-4zm-4 4h6v2H9z']),
  'out-pine': picture('Sosnowa gałązka', ['#477759', needle], ['#b28b5d', 'M4 20l15-16 1 1L5 21z']),
  'out-stone': picture('Kamień', ['#716c81', stone], ['#a299a5', 'M8 9h8l2 3h-11z']),
  'out-leaf': picture('Liść', ['#588352', leaf], ['#b5c475', 'M6 17l11-9 1 1L7 18z']),
  'out-oak': picture('Liść dębu', ['#547d4f', oak], ['#b3bd75', 'M11 7h2v10h-2z']),
  'out-acorn': picture('Żołądź', ['#a67648', acorn], ['#71573f', 'M4 9h16v4H4z'], ['#d7a761', 'M10 14h5v4h-5z']),
  'out-leaf-shadow': picture('Cień liścia', ['#4e4b63', leaf]),
  'out-stone-shadow': picture('Cień kamienia', ['#4e4b63', stone]),
  'out-cone-shadow': picture('Cień szyszki', ['#4e4b63', cone]),
  'out-acorn-shadow': picture('Cień żołędzia', ['#4e4b63', acorn]),
  'out-wing-shadow': picture('Cień motyla', ['#4e4b63', wings]),
  'out-drop-shadow': picture('Cień kropli', ['#4e4b63', drop]),
  'out-reeds': picture('Trzcina', ['#657c50', 'M7 7h2v14H7zm4-3h2v17h-2zm5 7h2v10h-2z'],
    ['#926747', 'M6 5h4v7H6zm4-3h4v8h-4zm5 7h4v7h-4z']),
  'out-small-ripple': ripples('Mała fala', 4),
  'out-mid-ripple': ripples('Średnia fala', 7),
  'out-big-ripple': ripples('Duża fala', 10),
  'out-round-pebble': picture('Okrągły kamyk', ['#807a84', 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0z']),
  'out-oval-pebble': picture('Owalny kamyk', ['#897b8b', 'M2 12a10 6 0 1 0 20 0 10 6 0 1 0-20 0z']),
  'out-square-pebble': picture('Czworokątny kamyk', ['#807a84', 'M5 5h14v14H5z']),
  'out-long-pebble': picture('Prostokątny kamyk', ['#897b8b', 'M2 7h20v10H2z']),
  'out-oak-tree': tree('Dąb z liśćmi', 'M4 6h5V3h8v3h4v9h-4v3H7v-3H3V9h1z', ['#a6b96e', 'M9 7h3v4H9zm6 3h3v4h-3z']),
  'out-pine-tree': tree('Sosna z igłami', 'M12 2l6 7h-3l6 7H3l6-7H6z', ['#81a467', 'M11 6h2v9h-2z']),
  'out-round-leaf': picture('Liść z zaokrąglonymi klapami', ['#8a925b', oak], ['#d4c180', 'M11 7h2v10h-2z']),
  'out-needles': picture('Cienkie igły', ['#4d775a', 'M3 20 16 3l2 1L5 21zm4 1L21 8l2 1L9 22z']),
  'out-leaf-shadow-pair': picture('Odbicie liścia', ['#3c7d83', leaf], ['#d6e6b5', 'M5 12h15v2H5z']),
  'out-stone-reflection': picture('Odbicie kamienia', ['#3c7d83', stone], ['#d6e6b5', 'M5 12h15v2H5z']),
  'out-reed-reflection': picture('Odbicie trzcin', ['#3c7d83', 'M7 5h2v16H7zm4-3h2v19h-2zm5 7h2v12h-2z'],
    ['#d6e6b5', 'M4 14h16v2H4z']),
  'out-spread-cloth': picture('Rozłożony koc', ['#b47482', 'M5 6h14l4 15H1z'], ['#fce0ac', 'M5 11h14v2H5zm-1 5h16v2H4z']),
  'out-packed-basket': picture('Koszyk na kocu', ['#b47482', 'M5 12h14l4 9H1z'], ['#a87548', 'M8 7h8v3h3v7H5v-7h3z'],
    ['#f4cd87', 'M9 8h6v2H9zm-2 4h10v3H7z']),
  'out-picnic-meal': picture('Posiłek na kocu', ['#b47482', 'M5 10h14l4 11H1z'], ['#fae8b6', 'M5 12h14v6H5z'],
    ['#b65663', 'M7 13h4v4H7zm6 0h4v4h-4z']),
  'out-blank-page': picture('Czysta kartka', ['#927d7a', 'M5 2h14v20H5z'], ['#fff0cd', 'M6 3h12v18H6z']),
  'out-drawn-page': picture('Kartka z rysunkiem', ['#927d7a', 'M5 2h14v20H5z'], ['#fff0cd', 'M6 3h12v18H6z'],
    ['#568255', 'M12 7l5 8H7zm-1 8h2v4h-2z']),
  'out-bound-book': picture('Gotowa książka', ['#8c657a', 'M3 4h18v16H3z'], ['#d4a6a3', 'M7 6h12v10H7z'],
    ['#f8e6b9', 'M9 8h8v2H9zm0 4h5v2H9z']),
} as const

export type OutdoorPictureId = keyof typeof outdoorPictures
export const outdoorPictureIds = Object.keys(outdoorPictures) as OutdoorPictureId[]
