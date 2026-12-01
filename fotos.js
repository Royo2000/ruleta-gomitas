// Fotos de la página. Si una foto no existe, se muestra la inicial con color.
window.FOTOS = {
  caras: {
    roy:   "img/caras/roy.jpg",
    jos:   "img/caras/jos.jpg",
    luigi: "img/caras/luigi.jpg",
    idoia: "img/caras/idoia.jpg",
    pablo: "img/caras/pablo.jpg"
  },
  // Fotos/videos de Sanborns para el fondo (se agregan aquí).
  sanborns: [1,2,3,4,5,6,7,8,9].map((n) => `img/sanborns/${n}.jpg`),
  // Videos de Sanborns (8 de mayo), sin audio, para el fondo y el teaser.
  videos: [1,2,3,4,5,6,7,8,9].map((n) => `video/v${n}.mp4`),
  // Videos verticales que se ven mejor en celular
  verticales: [1,2,6,7,8,9].map((n) => `video/v${n}.mp4`)
};
