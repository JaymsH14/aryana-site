/**
 * Every outbound link on the site lives here. Edit these, nothing else.
 * Any element with data-link="key" gets its href from this list.
 */
const LINKS = {
  gumroad: "https://pinkstonestudio.gumroad.com/", // the PinkStone Studio store, all packs
  bundle1: "https://pinkstonestudio.gumroad.com/l/aryana-desert-pool-villa",
  bundle2: "https://pinkstonestudio.gumroad.com/l/aryana-skyline-penthouse-nights",
  bundle3: "https://pinkstonestudio.gumroad.com/l/off-duty-glam",

  patreon: "https://www.patreon.com/cw/LexiandAryana",
  lexi: "https://lexisinclaire.com/", // Lexi's own site


  heartandsol: "https://www.myheartandsol.com/",

  // Contact form: FormSubmit emails each message to this address. The first message sends an
  // activation email; after activating, swap the address for the random string FormSubmit gives you.
  email: "https://formsubmit.co/ajax/digitalstoneai@gmail.com",

  instagram: "https://www.instagram.com/aryana_cortez",
  facebook: "https://www.facebook.com/aryana.cortez.official",

  // PinkStone Studios is not open yet (owner, 2026-12-23), so both go to this site's own coming soon page.
  // When it opens: studio "https://pinkstonestudios.com/" and studio_gallery "https://pinkstonestudios.com/gallery.html";
  // PinkStone-web/_tools/assemble.py turns those into https://pinkstonestudios.com/ addresses.
  studio: "coming-soon.html",
  studio_gallery: "coming-soon.html",
};
