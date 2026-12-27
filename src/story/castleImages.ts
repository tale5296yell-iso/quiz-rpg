import b1 from '../assets/art/backdrops/castle-field-1.webp'
import b2 from '../assets/art/backdrops/castle-field-2.webp'
import b3 from '../assets/art/backdrops/castle-field-3.webp'
import b4 from '../assets/art/backdrops/castle-field-4.webp'
import b5 from '../assets/art/backdrops/castle-field-5.webp'
import b6 from '../assets/art/backdrops/castle-field-6.webp'
import b8 from '../assets/art/backdrops/castle-field-8.webp'
import b9 from '../assets/art/backdrops/castle-lair.webp'
import img_b7 from './assets/castle/b7.webp'
import img_blank from './assets/castle/blank.webp'
import img_box from './assets/castle/box.webp'
import img_eigon from './assets/castle/castle-eigon.webp'
import img_kumagon from './assets/castle/castle-kumagon.webp'
import img_mother from './assets/castle/castle-mother.webp'
import img_shishiou from './assets/castle/castle-shishiou.webp'
import img_companions from './assets/castle/companions.webp'
import img_drawing from './assets/castle/drawing.webp'
import img_empty from './assets/castle/empty.webp'
import img_forest from './assets/castle/forest.webp'
import img_garden from './assets/castle/garden.webp'
import img_hat from './assets/castle/hat.webp'
import img_home from './assets/castle/home.webp'
import img_homeHug from './assets/castle/homeHug.webp'
import img_ice from './assets/castle/ice.webp'
import img_island from './assets/castle/island.webp'
import img_k0 from './assets/castle/k0.webp'
import img_k1 from './assets/castle/k1.webp'
import img_k2 from './assets/castle/k2.webp'
import img_k4 from './assets/castle/k4.webp'
import img_k5 from './assets/castle/k5.webp'
import img_k6 from './assets/castle/k6.webp'
import img_k7 from './assets/castle/k7.webp'
import img_k8 from './assets/castle/k8.webp'
import img_k9 from './assets/castle/k9.webp'
import img_k10 from './assets/castle/k10.webp'
import img_k11 from './assets/castle/k11.webp'
import img_k12 from './assets/castle/k12.webp'
import img_k14 from './assets/castle/k14.webp'
import img_k15 from './assets/castle/k15.webp'
import img_map from './assets/castle/map.webp'
import img_pouch from './assets/castle/pouch.webp'
import img_reply from './assets/castle/reply.webp'
import img_seal from './assets/castle/seal.webp'
import img_star from './assets/castle/star.webp'
import img_stars from './assets/castle/stars.webp'
import img_tea from './assets/castle/tea.webp'
import img_top from './assets/castle/top.webp'
import img_travelhat from './assets/castle/travelhat.webp'
import img_two from './assets/castle/two.webp'
import armor from './assets/foley/armor.mp3'
import sfx_call from './assets/foley/call.mp3'
import sfx_click from './assets/foley/click.mp3'
import sfx_climb from './assets/foley/climb.mp3'
import cloth from './assets/foley/cloth.mp3'
import sfx_cup from './assets/foley/cup.mp3'
import sfx_horn from './assets/foley/horn.mp3'
import sfx_leaves from './assets/foley/leaves.mp3'
import sfx_owl from './assets/foley/owl.mp3'
import paper from './assets/foley/paper.mp3'
import sfx_reply from './assets/foley/reply.mp3'
import songbirds from './assets/foley/songbirds.mp3'
import step from './assets/foley/step.mp3'
import sfx_steps from './assets/foley/steps.mp3'
import sfx_together from './assets/foley/together.mp3'
export const images: Readonly<Record<string, string>> = {
  b7: img_b7,
  blank: img_blank,
  box: img_box,
  companions: img_companions,
  drawing: img_drawing,
  eigon: img_eigon,
  empty: img_empty,
  forest: img_forest,
  garden: img_garden,
  hat: img_hat,
  home: img_home,
  homeHug: img_homeHug,
  ice: img_ice,
  island: img_island,
  k0: img_k0,
  k1: img_k1,
  k10: img_k10,
  k11: img_k11,
  k12: img_k12,
  k14: img_k14,
  k15: img_k15,
  k2: img_k2,
  k4: img_k4,
  k5: img_k5,
  k6: img_k6,
  k7: img_k7,
  k8: img_k8,
  k9: img_k9,
  kumagon: img_kumagon,
  map: img_map,
  mother: img_mother,
  pouch: img_pouch,
  reply: img_reply,
  seal: img_seal,
  shishiou: img_shishiou,
  star: img_star,
  stars: img_stars,
  tea: img_tea,
  top: img_top,
  travelhat: img_travelhat,
  two: img_two,
  b1,
  b2,
  b3,
  b4,
  b5,
  b6,
  b8,
  b9,
}
export const sounds: Readonly<Record<string, string>> = {
  armor,
  cloth,
  paper,
  step,
  distant: sfx_call,
  farewell: sfx_horn,
  climb: sfx_climb,
  reply: sfx_reply,
  together: sfx_together,
  call: sfx_call,
  click: sfx_click,
  cup: sfx_cup,
  horn: sfx_horn,
  leaves: sfx_leaves,
  gardenLeaves: sfx_leaves,
  songbirds,
  owl: sfx_owl,
  steps: sfx_steps,
}
