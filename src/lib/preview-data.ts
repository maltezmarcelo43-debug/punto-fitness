import type { Category, Product } from "./types";

// Design-only demo content from the Stitch prototype (products.json). Unverified:
// shown with a "Vista previa" label, never orderable, never stored as inventory.
export const PREVIEW_CATEGORIES: Category[] = [
  { id: "pc-1", slug: "proteinas", name: "Proteínas", parentSlug: null },
  { id: "pc-2", slug: "creatinas", name: "Creatinas", parentSlug: null },
  { id: "pc-3", slug: "pre-entrenos", name: "Pre-entrenos", parentSlug: null },
  { id: "pc-4", slug: "quemadores", name: "Quemadores", parentSlug: null },
  { id: "pc-5", slug: "isolatadas", name: "Aislada", parentSlug: "proteinas" },
  { id: "pc-6", slug: "hidrolizadas", name: "Hidrolizada", parentSlug: "proteinas" },
  { id: "pc-7", slug: "concentradas", name: "Concentrada", parentSlug: "proteinas" },
];

export const PREVIEW_PRODUCTS: Product[] = [
  {
    "id": "preview-prod-1",
    "slug": "gold-standard-100-whey-5-lbs",
    "name": "Gold Standard 100% Whey 5 lbs",
    "brand": "Optimum Nutrition",
    "categorySlug": "proteinas",
    "categoryName": "Proteínas",
    "subSlug": "isolatadas",
    "subName": "Aislada",
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuDvnQOTCivJj_Uzr1R8JZnGZmzssNCICgc3ozxCFfCtZWS7Ntv1KnwUX11OjSUfk8W5wrYNgqB-T3VZ2ZrBQf_qOtFMPei-i5DIZ3OlhMabi4nSTT4VVZ3sOpt7AGKayFf6jMUkIbFS7TyOD9ttNJXg8G5nWikZK33o3aftgP4OyJAShw7RFMd8xKmrpiZOUjo65MCCI4HZ_qKiIGr4O-9VjQxp9cUoEGPFeF3mOZQL",
    "featured": true,
    "sortOrder": 0,
    "variants": [
      {
        "id": "preview-prod-1-v1",
        "label": "Doble Chocolate",
        "price": 2850,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-2",
    "slug": "iso-100-hydrolyzed-5-lbs",
    "name": "ISO 100 Hydrolyzed 5 lbs",
    "brand": "Dymatize",
    "categorySlug": "proteinas",
    "categoryName": "Proteínas",
    "subSlug": "hidrolizadas",
    "subName": "Hidrolizada",
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuAs25_NpeGbrdTRIg8CMx_3fTTbmHIBGvqhtkoxkUVXmqvTlL2q0RY92d6Boom6vtTnE2vq-1WLcBXTOP-tDAKViWkLWGwPBtbWnZ3Rcpc6Ld-kQRtAjwOtIX9H6XuXYaR4LWAM8AcfhvVFLpofUDLy69iMvCWgQjdJ-9fQV-CPCOQgyaMvuoDgyJtM-U1r7ZAQ7zoXWz6pyCc6nMMUxPG1vIfz-VPn9LPKBv8TnabA",
    "featured": true,
    "sortOrder": 1,
    "variants": [
      {
        "id": "preview-prod-2-v1",
        "label": "Gourmet Chocolate",
        "price": 3450,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-3",
    "slug": "creatina-creapure-300g",
    "name": "Creatina Creapure® 300g",
    "brand": "Dymatize Nutrition",
    "categorySlug": "creatinas",
    "categoryName": "Creatinas",
    "subSlug": null,
    "subName": null,
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuA6cmAP2Ug4WCiRnJMzs33-eibYDOWaQqD11xr6C81wAhCT8l8I1G-pN4vXsY0D26PRGp8-u6ygA6xUZfAHB7JWWl3sREPOdmU1TBNTqPCsqLoGN_cTNUhoRP5bz7iiCCFtT9qSSnPdQser6R-yKNVWDF7GD3H8tTy7W98x0Ig11DwEShTLTQmEO85NvFy8BcejRf8R3CyvAOjH6R4qZk4wtflm5cF8RZIGK5DUjqEZ",
    "featured": true,
    "sortOrder": 2,
    "variants": [
      {
        "id": "preview-prod-3-v1",
        "label": "Sin Sabor (60 serv)",
        "price": 1150,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-4",
    "slug": "c4-original-pre-workout-30-serv",
    "name": "C4 Original Pre-Workout 30 serv",
    "brand": "Cellucor",
    "categorySlug": "pre-entrenos",
    "categoryName": "Pre-entrenos",
    "subSlug": null,
    "subName": null,
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuA3aNwNdtbpAj-2LEnCwB6aZGPeDObS1Ke8l47UVpXTnPy4_o32NtdFMvJWavdcqaqbrFW3-ZIxEefeaCtrCdBwvPHRZwp20ZO_d5tn9fcOTpNLsGcA9ptGGuWebxZZuI14jt5a88dnN4evkHn4gSzNxVALEgjM84HsryUyusoXdUEthTqLYvKtg22KReAy5avBYiqeN7AR6JuvSJcJneDMAIP64qZxIzX6utmBwIMU",
    "featured": true,
    "sortOrder": 3,
    "variants": [
      {
        "id": "preview-prod-4-v1",
        "label": "Icy Blue Razz",
        "price": 1450,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-5",
    "slug": "carnivor-beef-protein-4-lbs",
    "name": "Carnivor Beef Protein 4 lbs",
    "brand": "MuscleMeds",
    "categorySlug": "proteinas",
    "categoryName": "Proteínas",
    "subSlug": "isolatadas",
    "subName": "Aislada",
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuCoLWwNl8TZjdarImaEJoewcu6suHfX0dYF2Iq9uPXKAT7lAjWxxAXYzBedpkD4LD1JLGa-EUZBKPI8FuE4o8Zk9jrgL5h4YGOykvCDRwGHV-Xse73VWn5RIj8Z4ax1P71XtlyU9pAzzTUJzLI9tjqh0CHRTILsoomamfsNjMF-jiApep8nMhf-SxRrAOT_Qon7gd3kM96zCHx8nqQWSw16Q2dtqQUk-tJraELjQxSr",
    "featured": false,
    "sortOrder": 4,
    "variants": [
      {
        "id": "preview-prod-5-v1",
        "label": "Chocolate Caramelo",
        "price": 2600,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-6",
    "slug": "mutant-hardcore-whey-5-lbs",
    "name": "Mutant Hardcore Whey 5 lbs",
    "brand": "Mutant",
    "categorySlug": "proteinas",
    "categoryName": "Proteínas",
    "subSlug": "concentradas",
    "subName": "Concentrada",
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuD7pcVljqE84U_lr58ohxRM7VZOk2SFrg7rgrJ5tBmwWbQTthKKRJ3MzEJ68qblCY2RHVqYXS8v0i19uNffqJxJrfJlAxwgMqKJZ8BjsyFtyf60jj-BqCd6aa80qoYrrYYCv1Pi0-DcnV_lsPi4KWtDx3FW8hpNYxPlATaPrgB1y2y6arqukdXYLM9O9WJICdHR8KP6FRAt6pLIYqltIq_VI5nN9u-tH8lY4GTDhJOa",
    "featured": false,
    "sortOrder": 5,
    "variants": [
      {
        "id": "preview-prod-6-v1",
        "label": "Triple Chocolate Ice Cream",
        "price": 2550,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-7",
    "slug": "l-carnitine-3000-liquid-16-oz",
    "name": "L-Carnitine 3000 Liquid 16 oz",
    "brand": "Nutrex Research",
    "categorySlug": "quemadores",
    "categoryName": "Quemadores",
    "subSlug": null,
    "subName": null,
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuB6eyd6vx5NjP4fonYuIvaOwJpTXlq_5cZGYZyAdAVVsB-FetBxbkeWhXwF_1nI2zDNbTMluj7p1849aWBg6RjzINXi_SJ51EbfEvTe2KWQji2PnxU8HPsD35G0LMahddnGN8nsWeeUGr8q_ViIl06V-vsHkmnJREZ1HUuXnpBXN82uo2q-M_35j3UT33dZ9s3XYu3XTbF-Ya4qwCOEGr9_tniA_UW18VhaX7rCxtz_",
    "featured": false,
    "sortOrder": 6,
    "variants": [
      {
        "id": "preview-prod-7-v1",
        "label": "Manzana Verde",
        "price": 950,
        "stock": null
      }
    ],
    "preview": true
  },
  {
    "id": "preview-prod-8",
    "slug": "impact-whey-protein-4-4-lbs",
    "name": "Impact Whey Protein 4.4 lbs",
    "brand": "MyProtein",
    "categorySlug": "proteinas",
    "categoryName": "Proteínas",
    "subSlug": "concentradas",
    "subName": "Concentrada",
    "description": null,
    "image": "https://lh3.googleusercontent.com/aida-public/AB6AXuATcXd1U9T_E2rW6v2OSORgngHn5nheru0Q-B-7XeRHS71sNCzXDP-jpABKad65xzpe-eUocIQuDHBbNk590NJgKosi5mcyd_ilVQC2-noyELbY8nZhX6fVerNVh11BxdA-hioI6J-HSihIF5Z_Pk1Qi9TvLqgPMNpBmXSvsyS0OlykHvr0ETJl_8TCr1Isr3sTaHjP0CSK_7pO4kQ5dMOsCc4bjFB88yLwy9EqJTqa",
    "featured": false,
    "sortOrder": 7,
    "variants": [
      {
        "id": "preview-prod-8-v1",
        "label": "Vanilla Ice Cream",
        "price": 2350,
        "stock": null
      }
    ],
    "preview": true
  }
];
