// The products the store starts with. Once the admin changes one in the panel, the list in the store counts, not this one.
// cat: mansion | cars | crates | game      link: where "شراء" goes ("" = the button opens a support ticket instead)
const S = "https://blockspin1.rmz.gg/product/";
export const CATS = [["mansion", "القصر"], ["cars", "السيارات"], ["crates", "البكجات"], ["game", "داخل اللعبة"]];
export const PRODUCTS = [
  { id: "mansion-bundle", cat: "mansion", title: "حزمة القصر كاملة، البكجات كلها!", price: 299.99, old: 500, desc: "كل حزم القصر، سيارات أو بكجات الأسلحة، بنكر ومخزن تحت الأرض، كلها بحزمة وحدة.", link: S + "hzmh-alksr-kamlh-albkgat-klha-8", img: "bundle" },
  { id: "fishing-license", cat: "game", title: "رخصة الصيد!!", price: 40, old: 140, desc: "تسليم خلال 24 ساعة، والأرخص بالسعر.\nالرخصة نعطيك إياها بأي حساب تبيه.", link: S + "rkhsh-alsyd-1", img: "fishing" },
  { id: "car-crates", cat: "crates", title: "Car Crates | بكجات سيارة", price: 32.98, old: 32.99, desc: "سعر رخيص.", link: S + "car-crates-2", img: "crates" },
  { id: "fatboy-cycle", cat: "cars", title: "دباب بلوكسبين! | Fatboy Cycle", price: 140, old: 359.99, desc: "دباب بلوكسبين الأوميقا، أول متجر يوفره بالسعر ذا.", link: S + "dbab-bloksbyn-fatboy-cycle-3", img: "fatboy" },
  { id: "skip-pack", cat: "crates", title: "Skip Pack | سكب بكجات", price: 20, old: 24.99, desc: "أرخص سعر.", link: S + "skip-pack-skb-bkgat-3", img: "skip" },
  { id: "weapon-crate", cat: "crates", title: "Weapon Crate | بكج الأسلحة", price: 35, old: 120, desc: "تسليم فوري، وأرخص سعر.", link: S + "weapon-crate-bkg-alaslhh-4", img: "weapon" },
  { id: "humvee", cat: "cars", title: "الهمر | Humvee", price: 179, old: 400, desc: "أرخص سعر.", link: S + "alhmr-humvee-9", img: "humvee" },
  { id: "mansion", cat: "mansion", title: "Mansion | قصر", price: 49.99, old: 59.99, desc: "قصر بلوكسبين الأرخص بالسوق.\nوكذلك تسليم خلال 24 ساعة!!", link: S + "mansion-ksr-5", img: "mansion" },
  { id: "supra", cat: "cars", title: "سيارة السوبرا! | Supra Car، الحزمة الكاملة", price: 180, old: 450, desc: "بكج السوبرا مع 2 بكجات للألوان مع بكجين 2 نيترو.\nكذلك النيترو الملون مضمون الناري بـ 720 روب! حزمة كاملة.", link: S + "syarh-alsobra-supra-car-alhzmh-alkamlh-8", img: "supra" },
  { id: "mansion-underground", cat: "mansion", title: "كراج تحت الأرض للقصر | Mansion Underground", price: 18, old: 24, desc: "تسليم خلال 24 ساعة.", link: S + "krag-tht-alard-llksr-mansion-underground-4", img: "garage" },
  { id: "car-customs", cat: "cars", title: "بكجات الألوان | Car Customs", price: 35, old: 120, desc: "تسليم خلال 24 ساعة.", link: S + "car-customs-6", img: "customs" },
  { id: "car-plate", cat: "cars", title: "لوحة بلوكسبين | Car Plate", price: 40, old: 60, desc: "تسليم خلال 24 ساعة.", link: S + "lohh-bloksbyn-car-plate-7", img: "plate" },
  { id: "crew", cat: "game", title: "الكرو، طاقم | CREW", price: 18, old: 0, desc: "", link: "", img: "crew" },
  { id: "pawn-shop", cat: "mansion", title: "الباون شوب أو البياع | Pawn Shop", price: 32.99, old: 120, desc: "أرخص سعر.", link: S + "pawn-shop-4", img: "pawn" },
  { id: "basement", cat: "mansion", title: "الخزنة | Basement", price: 18, old: 25, desc: "أرخص سعر.", link: S + "alkhznh-basement-8", img: "vault" },
];
