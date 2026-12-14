// Textos fijos de la interfaz en cada idioma (spec 001). Es el ÚNICO lugar donde vive texto fijo
// de la interfaz: los componentes lo leen de `siteConfig.ui`, no lo escriben.
//
// Los tres idiomas deben tener exactamente las mismas claves y los mismos marcadores ({name},
// {dish}); `scripts/site-i18n.test.mjs` lo comprueba.
// Nota: este archivo lo importan también scripts de Node (type stripping): solo datos y una función
// sin tipos de compilador, extensiones `.ts` en rutas relativas, sin enums ni alias `@/`.

export const LANGUAGES = ["es", "en", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

export const UI_TEXT = {
  es: {
    nav: {
      home: "Inicio",
      about: "Nosotros",
      menu: "Menú",
      gallery: "Galería",
      location: "Ubicación y horarios",
      contact: "Contacto",
    },
    aria: { openMenu: "Abrir menú", whatsapp: "Contactar por WhatsApp", menuCategories: "Categorías del menú" },
    footer: { rights: "Todos los derechos reservados." },
    form: {
      title: "Envianos un mensaje",
      name: "Nombre",
      email: "Email",
      subject: "Asunto",
      message: "Mensaje",
      namePlaceholder: "Tu nombre",
      emailPlaceholder: "tu@email.com",
      subjectPlaceholder: "¿En qué podemos ayudarte?",
      messagePlaceholder: "Contanos tu consulta...",
      submit: "Enviar por WhatsApp",
    },
    info: { title: "Información de contacto", phone: "Teléfono", email: "Email", address: "Ubicación" },
    whatsapp: { title: "Escribinos por WhatsApp", subtitle: "Respondemos rápido" },
    place: { hours: "Horarios", address: "Dirección", directions: "Cómo llegar", mapTitle: "Mapa de la ubicación" },
    catalog: { reservar: "Reservar por WhatsApp", pedir: "Pedir por WhatsApp", consultar: "Consultar por WhatsApp" },
    message: {
      general: "Hola {name}, quiero hacer una consulta",
      reservar: "Hola, quiero reservar: {dish}",
      pedir: "Hola, quiero pedir: {dish}",
      consultar: "Hola, quiero consultar por: {dish}",
    },
    htmlLang: "es",
  },
  en: {
    nav: {
      home: "Home",
      about: "About us",
      menu: "Menu",
      gallery: "Gallery",
      location: "Location & hours",
      contact: "Contact",
    },
    aria: { openMenu: "Open menu", whatsapp: "Contact us on WhatsApp", menuCategories: "Menu categories" },
    footer: { rights: "All rights reserved." },
    form: {
      title: "Send us a message",
      name: "Name",
      email: "Email",
      subject: "Subject",
      message: "Message",
      namePlaceholder: "Your name",
      emailPlaceholder: "you@email.com",
      subjectPlaceholder: "How can we help you?",
      messagePlaceholder: "Tell us about your inquiry...",
      submit: "Send via WhatsApp",
    },
    info: { title: "Contact information", phone: "Phone", email: "Email", address: "Location" },
    whatsapp: { title: "Message us on WhatsApp", subtitle: "We reply quickly" },
    place: { hours: "Hours", address: "Address", directions: "Get directions", mapTitle: "Location map" },
    catalog: { reservar: "Book on WhatsApp", pedir: "Order on WhatsApp", consultar: "Ask on WhatsApp" },
    message: {
      general: "Hello {name}, I would like to ask a question",
      reservar: "Hello, I would like to book: {dish}",
      pedir: "Hello, I would like to order: {dish}",
      consultar: "Hello, I have a question about: {dish}",
    },
    htmlLang: "en",
  },
  pt: {
    nav: {
      home: "Início",
      about: "Sobre nós",
      menu: "Cardápio",
      gallery: "Galeria",
      location: "Localização e horários",
      contact: "Contato",
    },
    aria: { openMenu: "Abrir navegação", whatsapp: "Fale conosco pelo WhatsApp", menuCategories: "Categorias do cardápio" },
    footer: { rights: "Todos os direitos reservados." },
    form: {
      title: "Envie uma mensagem",
      name: "Nome",
      email: "E-mail",
      subject: "Assunto",
      message: "Mensagem",
      namePlaceholder: "Seu nome",
      emailPlaceholder: "voce@email.com",
      subjectPlaceholder: "Como podemos ajudar?",
      messagePlaceholder: "Conte-nos sobre sua dúvida...",
      submit: "Enviar pelo WhatsApp",
    },
    info: { title: "Informações de contato", phone: "Telefone", email: "E-mail", address: "Localização" },
    whatsapp: { title: "Escreva para nós no WhatsApp", subtitle: "Respondemos rapidamente" },
    place: { hours: "Horários", address: "Endereço", directions: "Como chegar", mapTitle: "Mapa da localização" },
    catalog: { reservar: "Reservar pelo WhatsApp", pedir: "Pedir pelo WhatsApp", consultar: "Consultar pelo WhatsApp" },
    message: {
      general: "Olá {name}, gostaria de fazer uma consulta",
      reservar: "Olá, gostaria de reservar: {dish}",
      pedir: "Olá, gostaria de pedir: {dish}",
      consultar: "Olá, tenho uma dúvida sobre: {dish}",
    },
    htmlLang: "pt-BR",
  },
};

// Rellena los marcadores {name}, {dish}… de un mensaje. Un marcador sin valor queda como está.
// Usa una función de reemplazo para que `$&` y similares del valor no se interpreten.
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}
