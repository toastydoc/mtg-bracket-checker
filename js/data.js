/*
 * Card data for MTG Bracket Checker.
 * Bracket rules and the Game Changers list follow the Commander Brackets beta
 * update of December 14, 2026:
 * https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026
 * When Wizards updates the list, edit GC below (category letters are in GCC).
 */
(function (root) {
const BR=[
{n:1,name:'Exhibition',c:'var(--b1)',turns:9,txt:'Theme and fun come first, not winning. No Game Changers, no two-card combos, no mass land denial, no more than one extra turn.'},
{n:2,name:'Battlecruiser',c:'var(--b2)',turns:8,txt:'Precons and casual decks: long games where everyone gets to do their thing. No Game Changers, no two-card combos, no mass land denial, no more than one extra turn.'},
{n:3,name:'Clash',c:'var(--b3)',turns:7,txt:'Upgraded decks with strong cards. Up to 3 Game Changers, none of them permanent fast mana. No two-card combos, no mass land denial, no more than one extra turn.'},
{n:4,name:'High-Power',c:'var(--b4)',turns:5,txt:'Explosive and tuned, but not max power. Up to 6 Game Changers, up to 3 of them permanent fast mana. Two-card combos and extra turns allowed. No mass land denial.'},
{n:5,name:'Unlimited',c:'var(--b5)',turns:null,txt:'Anything goes, including competitive (cEDH) decks.'}];

const GCC={D:'Disruption',T:'Tutor',R:'Resource advantage',F:'Fast mana',C:'Combo piece','?':'Flagged by Scryfall'};
const GC={
"Drannith Magistrate":"D","Enlightened Tutor":"T","Farewell":"D","Humility":"D","Serra's Sanctum":"F","Smothering Tithe":"R","Teferi's Protection":"D",
"Cyclonic Rift":"D","Displacer Kitten":"C","Fierce Guardianship":"D","Force of Will":"D","Gifts Ungiven":"T","Intuition":"T","Mana Drain":"R","Mystical Tutor":"T","Narset, Parter of Veils":"D","Rhystic Study":"R","Thassa's Oracle":"C",
"Ad Nauseam":"C","Bolas's Citadel":"R","Braids, Cabal Minion":"D","Demonic Consultation":"T","Demonic Tutor":"T","Entomb":"T","Griselbrand":"R","Imperial Seal":"T","Necropotence":"R","Opposition Agent":"D","Orcish Bowmasters":"D","Tainted Pact":"TC","Tergrid, God of Fright":"D","Vampiric Tutor":"T",
"Gamble":"T","Jeska's Will":"R","Underworld Breach":"C",
"Crop Rotation":"T","Gaea's Cradle":"F","Natural Order":"T","Seedborn Muse":"R","Survival of the Fittest":"T","Sylvan Primordial":"R","Worldly Tutor":"T",
"Aura Shards":"D","Grand Arbiter Augustin IV":"D","Notion Thief":"D",
"Ancient Tomb":"F","Chrome Mox":"F","Field of the Dead":"R","Gemstone Caverns":"F","Glacial Chasm":"D","Grim Monolith":"F","Lion's Eye Diamond":"F","Mana Vault":"F","Mishra's Workshop":"F","Mox Amber":"F","Mox Diamond":"F","Mox Opal":"F","The One Ring":"R","The Tabernacle at Pendrell Vale":"D"};

const COMBOS=[
["Thassa's Oracle","Demonic Consultation","Win: exile your library, then Oracle wins"],
["Thassa's Oracle","Tainted Pact","Win: exile your library, then Oracle wins"],
["Laboratory Maniac","Demonic Consultation","Win on next draw with an empty library"],
["Laboratory Maniac","Tainted Pact","Win on next draw with an empty library"],
["Jace, Wielder of Mysteries","Demonic Consultation","Win on next draw with an empty library"],
["Jace, Wielder of Mysteries","Tainted Pact","Win on next draw with an empty library"],
["Isochron Scepter","Dramatic Reversal","Infinite mana with rocks making 3+ mana"],
["Exquisite Blood","Sanguine Bond","Infinite life drain"],
["Exquisite Blood","Vito, Thorn of the Dusk Rose","Infinite life drain"],
["Exquisite Blood","Marauding Blight-Priest","Infinite life drain"],
["Exquisite Blood","Enduring Tenacity","Infinite life drain"],
["Exquisite Blood","Defiant Bloodlord","Infinite life drain"],
["Exquisite Blood","Starscape Cleric","Infinite life drain"],
["Exquisite Blood","Cliffhaven Vampire","Infinite life drain"],
["Sanguine Bond","Bloodthirsty Conqueror","Infinite life drain"],
["Vito, Thorn of the Dusk Rose","Bloodthirsty Conqueror","Infinite life drain"],
["Heliod, Sun-Crowned","Walking Ballista","Infinite damage"],
["Heliod, Sun-Crowned","Spike Feeder","Infinite life"],
["Archangel of Thune","Spike Feeder","Infinite life and counters"],
["Mikaeus, the Unhallowed","Triskelion","Infinite damage"],
["Kiki-Jiki, Mirror Breaker","Zealous Conscripts","Infinite hasty tokens"],
["Kiki-Jiki, Mirror Breaker","Pestermite","Infinite hasty tokens"],
["Kiki-Jiki, Mirror Breaker","Deceiver Exarch","Infinite hasty tokens"],
["Kiki-Jiki, Mirror Breaker","Felidar Guardian","Infinite hasty tokens"],
["Kiki-Jiki, Mirror Breaker","Restoration Angel","Infinite hasty tokens"],
["Kiki-Jiki, Mirror Breaker","Village Bell-Ringer","Infinite hasty tokens"],
["Kiki-Jiki, Mirror Breaker","Bounding Krasis","Infinite hasty tokens"],
["Splinter Twin","Pestermite","Infinite hasty tokens"],
["Splinter Twin","Deceiver Exarch","Infinite hasty tokens"],
["Splinter Twin","Zealous Conscripts","Infinite hasty tokens"],
["Splinter Twin","Village Bell-Ringer","Infinite hasty tokens"],
["Saheeli Rai","Felidar Guardian","Infinite hasty tokens"],
["Dualcaster Mage","Twinflame","Infinite hasty tokens"],
["Dualcaster Mage","Heat Shimmer","Infinite hasty tokens"],
["Devoted Druid","Vizier of Remedies","Infinite green mana"],
["Basalt Monolith","Rings of Brighthearth","Infinite colorless mana"],
["Basalt Monolith","Forsaken Monument","Infinite colorless mana"],
["Basalt Monolith","Power Artifact","Infinite colorless mana"],
["Grim Monolith","Power Artifact","Infinite colorless mana"],
["Kinnan, Bonder Prodigy","Basalt Monolith","Infinite colorless mana"],
["Auriok Salvagers","Lion's Eye Diamond","Infinite mana"],
["Grand Architect","Pili-Pala","Infinite mana"],
["Freed from the Real","Bloom Tender","Infinite mana"],
["Niv-Mizzet, Parun","Curiosity","Infinite damage"],
["Niv-Mizzet, Parun","Ophidian Eye","Infinite damage"],
["Niv-Mizzet, Parun","Tandem Lookout","Infinite damage"],
["Niv-Mizzet, the Firemind","Curiosity","Infinite damage"],
["Niv-Mizzet, the Firemind","Ophidian Eye","Infinite damage"],
["Niv-Mizzet, the Firemind","Tandem Lookout","Infinite damage"],
["Deadeye Navigator","Peregrine Drake","Infinite mana"],
["Deadeye Navigator","Palinchron","Infinite mana"],
["Deadeye Navigator","Great Whale","Infinite mana"],
["Food Chain","Eternal Scourge","Infinite creature mana"],
["Food Chain","Misthollow Griffin","Infinite creature mana"],
["Food Chain","Squee, the Immortal","Infinite creature mana"],
["Worldgorger Dragon","Animate Dead","Infinite mana and ETBs"],
["Worldgorger Dragon","Dance of the Dead","Infinite mana and ETBs"],
["Worldgorger Dragon","Necromancy","Infinite mana and ETBs"],
["Painter's Servant","Grindstone","Mill a whole library"],
["Cephalid Illusionist","Nomads en-Kor","Mill your whole library"],
["Bloodchief Ascension","Mindcrank","Mill and drain every opponent"],
["Duskmantle Guildmage","Mindcrank","Mill and drain every opponent"],
["Godo, Bandit Warlord","Helm of the Host","Infinite combat steps"],
["Aggravated Assault","Sword of Feast and Famine","Infinite combat steps"],
["Aggravated Assault","Savage Ventmaw","Infinite combat steps"],
["Hellkite Charger","Sword of Feast and Famine","Infinite combat steps"],
["Hellkite Charger","Bear Umbra","Infinite combat steps"],
["Earthcraft","Squirrel Nest","Infinite squirrel tokens"],
["Midnight Guard","Presence of Gond","Infinite tokens"]];

const EXTRA=["Time Warp","Temporal Manipulation","Capture of Jingzhou","Walk the Aeons","Temporal Mastery","Time Stretch","Expropriate","Nexus of Fate","Karn's Temporal Sundering","Beacon of Tomorrows","Temporal Trespass","Part the Waterveil","Alrund's Epiphany","Medomai the Ageless","Sage of Hours","Magistrate's Scepter","Notorious Throng","Savor the Moment","Time Vault","Final Fortune","Last Chance","Warrior's Oath","Lighthouse Chronologist","Timestream Navigator","Wanderwine Prophets","Seedtime","Stitch in Time","Temporal Extortion","Plea for Power","Chance for Glory","Time Sieve","Lost Isle Calling","Rise of the Eldrazi","Teferi, Master of Time","Ral Zarek","Mu Yanling","Ugin's Nexus","Time Walk"];

const MLD=["Armageddon", "Ravages of War", "Catastrophe", "Decree of Annihilation", "Jokulhaups", "Obliterate", "Ruination", "Wildfire", "Destructive Force", "Burning of Xinye", "Impending Disaster", "Sunder", "Upheaval", "Winter Orb", "Static Orb", "Rising Waters", "Hokori, Dust Drinker", "Back to Basics", "Blood Moon", "Magus of the Moon", "Contamination", "Infernal Darkness", "Global Ruin", "Boom // Bust", "Epicenter", "Tectonic Break", "Keldon Firebombers", "Fall of the Thran", "Myojin of Infinite Rage", "Thoughts of Ruin", "Cataclysm", "Apocalypse", "Devastation", "Death Cloud", "Stasis", "Desolation Angel", "Razia's Purification", "Mana Vortex", "Tangle Wire", "Hall of Gemstone", "Ritual of Subdual", "Dimensional Breach", "Worldfire"];

const TUTORS=["Diabolic Tutor","Diabolic Intent","Grim Tutor","Imperial Recruiter","Eladamri's Call","Chord of Calling","Green Sun's Zenith","Finale of Devastation","Birthing Pod","Fabricate","Whir of Invention","Tribute Mage","Trinket Mage","Idyllic Tutor","Steelshaper's Gift","Sterling Grove","Personal Tutor","Merchant Scroll","Muddle the Mixture","Beseech the Mirror","Wishclaw Talisman","Scheming Symmetry","Profane Tutor","Dark Petition","Increasing Ambition","Rhystic Tutor","Diabolic Revelation","Demonic Collusion","Sidisi, Undead Vizier","Razaketh, the Foulblooded","Final Parting","Buried Alive","Sylvan Tutor","Summoner's Pact","Defense of the Heart","Signal the Clans","Recruiter of the Guard","Ranger-Captain of Eos","Stoneforge Mystic","Urza's Saga","Mastermind's Acquisition","Spellseeker","Solve the Equation","Long-Term Plans","Lim-Dûl's Vault","Insidious Dreams","Liliana Vess","Reshape","Tolaria West","Bring to Light","Neoform","Eldritch Evolution","Prime Speaker Vannifar","Fauna Shaman","Infernal Tutor","Plunge into Darkness","Lively Dirge","Jarad's Orders","Corpse Connoisseur","Fierce Empath","Wargate","Open the Armory","Three Dreams","Academy Rector","Arena Rector","Moonsilver Key","Ranger of Eos","Goblin Matron","Goblin Recruiter","Pattern of Rebirth","Captain Sisay","Sanctum of All","Kaho, Minamo Historian","Shred Memory","Dimir Machinations","Drift of Phantasms"];

const FAST=["Sol Ring","Lotus Petal","Dark Ritual","Cabal Ritual","Culling the Weak","Rite of Flame","Seething Song","Pyretic Ritual","Desperate Ritual","Simian Spirit Guide","Elvish Spirit Guide","Jeweled Amulet","Springleaf Drum","Lotus Bloom","Mox Tantalite","Mana Geyser","Channel","Grim Monolith","Basalt Monolith","Mana Vault","Chrome Mox","Mox Diamond","Mox Opal","Mox Amber","Lion's Eye Diamond","Ancient Tomb","Gemstone Caverns","Gaea's Cradle","Serra's Sanctum","Mishra's Workshop","City of Traitors","Sol Talisman","Treasonous Ogre","Tinder Wall","Burnt Offering","Songs of the Damned"];

const RAMP=["Llanowar Elves","Elvish Mystic","Fyndhorn Elves","Birds of Paradise","Noble Hierarch","Avacyn's Pilgrim","Arbor Elf","Elves of Deep Shadow","Deathrite Shaman","Delighted Halfling","Utopia Sprawl","Wild Growth","Carpet of Flowers","Boreal Druid","Ignoble Hierarch","Gilded Goose","Joraga Treespeaker","Paradise Druid","Bloom Tender","Priest of Titania","Elvish Archdruid","Arcane Signet","Fellwar Stone","Mind Stone","Thought Vessel","Coldsteel Heart","Prismatic Lens","Marble Diamond","Sky Diamond","Charcoal Diamond","Fire Diamond","Moss Diamond","Commander's Sphere","Everflowing Chalice","Wayfarer's Bauble","Nature's Lore","Three Visits","Rampant Growth","Farseek","Skyshroud Claim","Cultivate","Kodama's Reach","Sakura-Tribe Elder","Wood Elves","Explore","Growth Spiral","Smothering Tithe","Jeweled Lotus","Talisman of Progress","Orzhov Signet","Azorius Signet","Dimir Signet","Rakdos Signet","Gruul Signet","Selesnya Signet","Golgari Signet","Izzet Signet","Boros Signet","Simic Signet","Dockside Extortionist","Ornithopter of Paradise","Tireless Provisioner","Lotus Cobra","Rofellos, Llanowar Emissary","Somberwald Sage","Selvala, Heart of the Wilds","Bountiful Landscape","Mana Crypt","Worn Powerstone","Hedron Archive","Gilded Lotus","Thran Dynamo","Patriar's Seal"];
const RAMPRE=/^talisman of |signet$|diamond$/;

const BANNED=["Adriana's Valor","Advantageous Proclamation","Amulet of Quoz","Ancestral Recall","Assemble the Rank and Vile","Backup Plan","Balance","Black Lotus","Brago's Favor","Bronze Tablet","Channel","Chaos Orb","Cleanse","Contract from Below","Crusade","Darkpact","Demonic Attorney","Dockside Extortionist","Double Stroke","Echoing Boon","Emissary's Ploy","Emrakul, the Aeons Torn","Erayo, Soratami Ascendant","Falling Star","Fastbond","Flash","Golos, Tireless Pilgrim","Hired Heist","Hold the Perimeter","Hullbreacher","Hymn of the Wilds","Immediate Action","Imprison","Incendiary Dissent","Invoke Prejudice","Iona, Shield of Emeria","Iterative Analysis","Jeweled Bird","Jeweled Lotus","Jihad","Karakas","Leovold, Emissary of Trest","Library of Alexandria","Limited Resources","Mana Crypt","Mox Emerald","Mox Jet","Mox Pearl","Mox Ruby","Mox Sapphire","Muzzio's Preparations","Nadu, Winged Wisdom","Natural Unity","Paradox Engine","Power Play","Pradesh Gypsies","Primeval Titan","Prophet of Kruphix","Rebirth","Recurring Nightmare","Rofellos, Llanowar Emissary","Secrets of Paradise","Secret Summoning","Sentinel Dispatch","Shahrazad","Sovereign's Realm","Stone-Throwing Devils","Summoner's Bond","Sundering Titan","Tempest Efreet","Time Vault","Time Walk","Timmerian Fiends","Tinker","Tolarian Academy","Trade Secrets","Unexpected Potential","Upheaval","Weight Advantage","Worldknit","Yawgmoth's Bargain"];


// Tutors that can find most combo pieces; only these count in the combo odds.
const ANY_TUTORS=["Demonic Tutor", "Vampiric Tutor", "Imperial Seal", "Grim Tutor", "Diabolic Tutor", "Diabolic Intent", "Beseech the Mirror", "Wishclaw Talisman", "Profane Tutor", "Dark Petition", "Increasing Ambition", "Rhystic Tutor", "Diabolic Revelation", "Demonic Collusion", "Sidisi, Undead Vizier", "Razaketh, the Foulblooded", "Final Parting", "Long-Term Plans", "Liliana Vess", "Mastermind's Acquisition", "Lim-Dûl's Vault", "Insidious Dreams", "Scheming Symmetry", "Personal Tutor", "Mystical Tutor", "Enlightened Tutor", "Worldly Tutor", "Gamble", "Tainted Pact"];
// Removed from the Game Changer list on Dec 14, 2026; ignore if Scryfall still flags them.
const GC_REMOVED=["Biorhythm","Coalition Victory","Consecrated Sphinx","Panoptic Mirror"];

const DATA = { BR, GCC, GC, COMBOS, EXTRA, MLD, TUTORS, ANY_TUTORS, GC_REMOVED, FAST, RAMP, RAMPRE, BANNED };
if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
else root.BracketData = DATA;
})(this);
