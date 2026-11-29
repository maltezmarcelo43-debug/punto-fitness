export type Guide = {
  id: string;
  title: string;
  summary: string;
  points: string[];
  caution?: string;
};

export const GUIDES_DISCLAIMER =
  "Información general con fines educativos. No sustituye el consejo de un médico o nutricionista, y los suplementos no tratan ni previenen enfermedades.";

export const GUIDES: Guide[] = [
  {
    id: "creatina",
    title: "Creatina: cómo se usa",
    summary: "Es uno de los suplementos más estudiados para la fuerza y los esfuerzos cortos e intensos.",
    points: [
      "La forma más común y estudiada es la creatina monohidratada.",
      "Una toma diaria de 3 a 5 g suele ser suficiente; la constancia importa más que la hora.",
      "También se toma en los días de descanso.",
      "Mézclala con agua u otra bebida y mantente bien hidratado durante el día.",
    ],
    caution:
      "Si tienes alguna condición de salud, en especial renal, o estás embarazada o en lactancia, consulta antes con un profesional de salud.",
  },
  {
    id: "proteina",
    title: "Proteína en polvo: ¿concentrado o aislado?",
    summary:
      "Es una forma práctica de completar la proteína que ya comes en el día; no reemplaza una alimentación variada.",
    points: [
      "El concentrado suele ser más económico y conserva algo de lactosa y grasa.",
      "El aislado se procesa más y trae menos lactosa, por lo que algunas personas lo toleran mejor.",
      "Una porción típica aporta entre 20 y 30 g de proteína; revisa la etiqueta de cada producto.",
      "Puedes tomarla después de entrenar o en cualquier momento que te ayude a llegar a tu meta diaria.",
    ],
  },
  {
    id: "pre-entreno",
    title: "Pre-entreno: lo básico antes de usarlo",
    summary: "Muchos pre-entrenos buscan darte energía para entrenar, casi siempre con cafeína.",
    points: [
      "Revisa cuántos miligramos de cafeína trae cada porción.",
      "Empieza con media porción para ver cómo lo toleras.",
      "Evita tomarlo tarde en la noche, porque puede afectar el sueño.",
      "Cuenta también la cafeína de otras fuentes, como el café o las bebidas energéticas.",
    ],
    caution:
      "Si tomas medicamentos, tienes problemas del corazón o presión alta, o estás embarazada o en lactancia, consulta con un profesional de salud antes de usarlo.",
  },
  {
    id: "etiqueta",
    title: "Cómo leer la etiqueta de un suplemento",
    summary: "Unos minutos leyendo la etiqueta te ayudan a comparar productos con criterio.",
    points: [
      "Fíjate en el tamaño de la porción y cuántas porciones trae el envase.",
      "Compara la cantidad real de proteína, creatina o cafeína por porción, no solo el tamaño del envase.",
      "Revisa la fecha de vencimiento y que el empaque esté sellado.",
      "Lee la lista de ingredientes y de alérgenos, por ejemplo leche, soya o frutos secos.",
    ],
  },
  {
    id: "objetivo",
    title: "Cómo empezar según tu objetivo",
    summary:
      "Los suplementos complementan, no reemplazan, una buena alimentación, el entrenamiento y el descanso.",
    points: [
      "Para ganar músculo: primero come suficiente proteína y entrena con constancia; la proteína en polvo y la creatina son de las opciones más usadas.",
      "Para tener energía al entrenar: algunas personas usan un pre-entreno con cafeína, con cuidado.",
      "Si estás empezando: elige un solo producto, úsalo unas semanas y luego decide si necesitas otro.",
    ],
  },
];
