export const mainNav = [
  { href: "/es/", label: "Inicio" },
  { href: "/es/vehiculos/", label: "Vehículos" },
  { href: "/es/nosotros/", label: "Nosotros" },
  { href: "/es/como-alquilar/", label: "Cómo alquilar" },
  { href: "/es/preguntas-frecuentes/", label: "Preguntas frecuentes" },
  { href: "/es/contacto/", label: "Contacto" },
] as const;

export const footerNav = {
  legales: [
    { href: "/es/nosotros/", label: "Sobre Nosotros" },
    { href: "/es/terminos-y-condiciones/", label: "Términos y Condiciones" },
    { href: "/es/preguntas-frecuentes/", label: "FAQ" },
    { href: "/es/politica-de-privacidad/", label: "Política de Privacidad" },
  ],
  rentar: [
    { href: "/es/como-alquilar/", label: "¿Cómo alquilar un auto?" },
    { href: "/es/rentas-corporativas/", label: "Rentas Corporativas" },
  ],
} as const;
