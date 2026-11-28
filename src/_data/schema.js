// Données structurées (JSON-LD) construites à partir de site.json et courses.json.
import site from "./site.json" with { type: "json" };
import courses from "./courses.json" with { type: "json" };

const home = site.url.replace(/\/?$/, "/");
const a = site.contact.addressParts;

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: home,
  logo: home + "assets/img/apple-touch-icon.png",
  description: site.description,
  email: site.contact.email,
  telephone: site.contact.phoneHref,
  address: {
    "@type": "PostalAddress",
    streetAddress: a.street,
    postalCode: a.postalCode,
    addressLocality: a.city,
    addressCountry: a.country,
  },
};

const courseList = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: courses.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Course",
      name: c.title,
      description: c.text,
      educationalLevel: c.level,
      inLanguage: "fr",
      provider: { "@type": "Organization", name: site.name, sameAs: home },
    },
  })),
};

export default { organization, courseList };
