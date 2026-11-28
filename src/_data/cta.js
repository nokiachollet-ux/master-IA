// Appels à l'action communs à tout le site.
// Si un lien de prise de rendez-vous (Calendly, Cal.com…) est renseigné dans
// site.json → booking.url, le bouton principal y mène directement.
import site from "./site.json" with { type: "json" };

const booking = site.booking.url.trim();

export default {
  primary: booking
    ? { href: booking, label: site.booking.label || "Réserver un appel", short: "Réserver" }
    : { href: "contact.html#formulaire", label: "Demander un appel découverte", short: "Appel découverte" },
};
