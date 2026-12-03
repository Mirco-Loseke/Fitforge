// ─── Ernaehrung: Standard-Rezepte, Mengen, Produkte, Portionen ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// ─── Recipes Page ─────────────────────────────────────────────────────────────
const DEFAULT_RECIPES=[
  {id:1,name:"Hähnchen mit Reis",kcal:520,protein:45,carbs:48,fat:8,time:25,category:"Mittagessen",ingredients:[{name:"Hähnchenbrust",amount:"200g"},{name:"Reis",amount:"150g"},{name:"Brokkoli",amount:"100g"},{name:"Olivenöl",amount:"1 EL"},{name:"Salz & Pfeffer",amount:"nach Geschmack"}],steps:["Reis nach Packungsanleitung kochen.","Hähnchen in Würfel schneiden und in Olivenöl anbraten.","Brokkoli 5 Min dämpfen.","Alles zusammen servieren."],tags:["High Protein","Low Fat","Meal Prep"]},
  {id:2,name:"Protein Overnight Oats",kcal:420,protein:32,carbs:52,fat:9,time:5,category:"Frühstück",ingredients:[{name:"Haferflocken",amount:"80g"},{name:"Magerquark",amount:"150g"},{name:"Proteinpulver",amount:"30g"},{name:"Milch",amount:"150ml"},{name:"Banane",amount:"1 Stück"},{name:"Blaubeeren",amount:"50g"}],steps:["Haferflocken mit Milch mischen.","Quark und Proteinpulver unterrühren.","Über Nacht im Kühlschrank lassen.","Mit Banane und Blaubeeren toppen."],tags:["High Protein","Frühstück","Meal Prep"]},
  {id:3,name:"Lachs mit Süßkartoffel",kcal:580,protein:38,carbs:45,fat:18,time:30,category:"Abendessen",ingredients:[{name:"Lachsfilet",amount:"200g"},{name:"Süßkartoffel",amount:"200g"},{name:"Spinat",amount:"100g"},{name:"Knoblauch",amount:"2 Zehen"},{name:"Zitrone",amount:"½ Stück"},{name:"Olivenöl",amount:"1 EL"}],steps:["Süßkartoffel in Würfel schneiden und 20 Min bei 200°C backen.","Lachs in Olivenöl mit Knoblauch 4 Min je Seite braten.","Spinat kurz in der Pfanne zusammenfallen lassen.","Mit Zitrone beträufeln und servieren."],tags:["Omega-3","High Protein","Clean Eating"]},
  {id:4,name:"Protein Pancakes",kcal:380,protein:28,carbs:40,fat:10,time:15,category:"Frühstück",ingredients:[{name:"Haferflocken",amount:"100g"},{name:"Eier",amount:"2 Stück"},{name:"Quark",amount:"100g"},{name:"Proteinpulver",amount:"20g"},{name:"Backpulver",amount:"1 TL"},{name:"Milch",amount:"50ml"}],steps:["Alle Zutaten im Mixer mixen.","Pfanne mit wenig Öl erhitzen.","Kleine Pancakes bei mittlerer Hitze backen.","Mit Beeren oder Sirup servieren."],tags:["High Protein","Frühstück","Low Fat"]},
  {id:5,name:"Thunfisch Wrap",kcal:450,protein:35,carbs:42,fat:12,time:10,category:"Mittagessen",ingredients:[{name:"Vollkornwrap",amount:"2 Stück"},{name:"Thunfisch (Dose)",amount:"200g"},{name:"Magerquark",amount:"100g"},{name:"Gurke",amount:"½ Stück"},{name:"Tomate",amount:"1 Stück"},{name:"Eisbergsalat",amount:"2 Blätter"}],steps:["Thunfisch abtropfen lassen und mit Quark mischen.","Gemüse schneiden.","Wrap belegen und einrollen.","Sofort servieren."],tags:["Quick","High Protein","Low Carb"]},
  {id:6,name:"Veggie Bowl",kcal:480,protein:22,carbs:58,fat:14,time:20,category:"Mittagessen",ingredients:[{name:"Quinoa",amount:"100g"},{name:"Kichererbsen",amount:"150g"},{name:"Avocado",amount:"½ Stück"},{name:"Kirschtomaten",amount:"100g"},{name:"Gurke",amount:"½ Stück"},{name:"Tahini",amount:"2 EL"},{name:"Zitronensaft",amount:"1 EL"}],steps:["Quinoa kochen.","Kichererbsen in Olivenöl rösten.","Gemüse schneiden.","Alles in Bowl anrichten und mit Tahini-Dressing beträufeln."],tags:["Vegan","High Carb","Clean Eating"]},
  {id:7,name:"Rührei mit Lachs",kcal:420,protein:36,carbs:4,fat:28,time:10,category:"Frühstück",ingredients:[{name:"Eier",amount:"3 Stück"},{name:"Räucherlachs",amount:"100g"},{name:"Vollkornbrot",amount:"2 Scheiben"},{name:"Frischkäse",amount:"2 EL"},{name:"Schnittlauch",amount:"nach Geschmack"}],steps:["Eier in Butter langsam rühren.","Brot toasten und mit Frischkäse bestreichen.","Rührei auf Brot legen.","Mit Lachs und Schnittlauch toppen."],tags:["High Protein","Keto-freundlich","Quick"]},
  {id:8,name:"Beef Stir Fry",kcal:540,protein:42,carbs:35,fat:20,time:20,category:"Abendessen",ingredients:[{name:"Rindfleisch",amount:"200g"},{name:"Brokkoli",amount:"150g"},{name:"Paprika",amount:"1 Stück"},{name:"Sojasoße",amount:"3 EL"},{name:"Ingwer",amount:"1 TL"},{name:"Knoblauch",amount:"2 Zehen"},{name:"Reis",amount:"100g"}],steps:["Reis kochen.","Fleisch in dünne Streifen schneiden und scharf anbraten.","Gemüse hinzufügen und 5 Min mitbraten.","Mit Sojasoße, Ingwer und Knoblauch würzen."],tags:["High Protein","Asian","Quick"]},
  {id:9,name:"Linsencurry mit Spinat",kcal:460,protein:24,carbs:65,fat:12,time:25,category:"Mittagessen",ingredients:[{name:"Rote Linsen",amount:"120g"},{name:"Kokosmilch",amount:"100ml"},{name:"Babyspinat",amount:"80g"},{name:"Currypaste",amount:"1 EL"},{name:"Süßkartoffel",amount:"1 Stück"}],steps:["Süßkartoffel würfeln und kochen.","Linsen hinzufügen und weich garen.","Kokosmilch und Currypaste unterrühren.","Zum Schluss Spinat unterheben.","Heiß servieren."],tags:["Vegan","High Fiber"]},
  {id:10,name:"Hähnchen-Brokkoli Pfanne",kcal:480,protein:52,carbs:12,fat:18,time:15,category:"Mittagessen",ingredients:[{name:"Hähnchenbrust",amount:"250g"},{name:"Brokkoli",amount:"200g"},{name:"Mandelstifte",amount:"20g"},{name:"Sojasoße",amount:"2 EL"}],steps:["Hähnchen scharf anbraten.","Brokkoli-Röschen dazugeben und 5 Min dünsten.","Mit Mandeln toppen und Sojasoße würzen."],tags:["Low Carb","High Protein"]},
  {id:11,name:"Quinoa-Salat mit Feta",kcal:490,protein:18,carbs:54,fat:22,time:15,category:"Mittagessen",ingredients:[{name:"Quinoa",amount:"100g"},{name:"Feta",amount:"100g"},{name:"Gurke",amount:"½ Stück"},{name:"Paprika",amount:"1 Stück"},{name:"Olivenöl",amount:"1 EL"}],steps:["Quinoa kochen.","Gemüse würfeln.","Feta zerbröseln.","Alles mit Olivenöl und Zitronensaft mischen."],tags:["Veggie","Vollwertig"]},
  {id:12,name:"Ofen-Lachs mit Spargel",kcal:520,protein:42,carbs:8,fat:32,time:20,category:"Abendessen",ingredients:[{name:"Lachsfilet",amount:"200g"},{name:"Grüner Spargel",amount:"250g"},{name:"Zitrone",amount:"1 Stück"},{name:"Dill",amount:"frisch"}],steps:["Lachs and Spargel auf Backblech legen.","Zitrone und Dill darüber geben.","Bei 200°C ca. 12-15 Min garen."],tags:["Omega-3","Paleo"]},
  {id:13,name:"Shakshuka",kcal:380,protein:22,carbs:18,fat:26,time:20,category:"Frühstück",ingredients:[{name:"Eier",amount:"3 Stück"},{name:"Tomaten gestückelt",amount:"400g"},{name:"Zwiebel",amount:"1 Stück"},{name:"Kreuzkümmel",amount:"1 TL"}],steps:["Zwiebel goldbraun braten.","Tomaten und Gewürze hinzufügen, einkochen lassen.","Eier vorsichtig in Soße geben und 8 Min stocken lassen."],tags:["Low Carb","Veggie"]},
  {id:14,name:"Rindersteak mit Pilzen",kcal:560,protein:48,carbs:5,fat:38,time:15,category:"Abendessen",ingredients:[{name:"Rumpsteak",amount:"250g"},{name:"Champignons",amount:"150g"},{name:"Kräuterbutter",amount:"10g"}],steps:["Steak je Seite 3-4 Min braten.","Pilze in derselben Pfanne anbraten.","Mit Kräuterbutter servieren."],tags:["Keto","High Protein"]},
  {id:15,name:"Griechischer Joghurt mit Nüssen",kcal:340,protein:22,carbs:12,fat:24,time:5,category:"Snack",ingredients:[{name:"Griechischer Joghurt",amount:"200g"},{name:"Walnüsse",amount:"30g"},{name:"Honig",amount:"1 EL"}],steps:["Joghurt in eine Schüssel geben.","Nüsse grob hacken.","Mit Honig garnieren."],tags:["Quick","Snack"]},
  {id:16,name:"Puten-Wrap mit Hummus",kcal:420,protein:34,carbs:38,fat:14,time:10,category:"Mittagessen",ingredients:[{name:"Vollkornwrap",amount:"1 Stück"},{name:"Putenbrust",amount:"150g"},{name:"Hummus",amount:"2 EL"},{name:"Rucola",amount:"Handvoll"}],steps:["Wrap mit Hummus bestreichen.","Putenstreifen und Rucola darauflegen.","Eng rollen und genießen."],tags:["Quick","Meal Prep"]},
  {id:17,name:"Garnelen-Knoblauch Pfanne",kcal:310,protein:45,carbs:6,fat:12,time:10,category:"Abendessen",ingredients:[{name:"Garnelen",amount:"250g"},{name:"Knoblauch",amount:"3 Zehen"},{name:"Petersilie",amount:"frisch"}],steps:["Öl erhitzen, Knoblauch kurz anbraten.","Garnelen ca. 2 Min pro Seite garen.","Mit Petersilie bestreuen."],tags:["Lean","High Protein"]},
  {id:18,name:"Chia-Pudding mit Kokos",kcal:290,protein:10,carbs:15,fat:22,time:60,category:"Snack",ingredients:[{name:"Chiasamen",amount:"3 EL"},{name:"Kokosmilch",amount:"200ml"},{name:"Vanilleextrakt",amount:"wenig"}],steps:["Alle Zutaten in Glas rühren.","Mindestens 1 Stunde quellen lassen.","Optional mit Beeren toppen."],tags:["Healthy Fats","Vegan"]},
  {id:19,name:"Thunfisch-Salat (Low Cal)",kcal:260,protein:42,carbs:4,fat:8,time:5,category:"Snack",ingredients:[{name:"Thunfisch (Dose)",amount:"150g"},{name:"Gewürzgurke",amount:"2 Stück"},{name:"Hüttenkäse",amount:"100g"}],steps:["Thunfisch abgießen.","Gurken würfeln.","Alles vermischen, salzen und pfeffern."],tags:["Lean","High Protein"]},
  {id:20,name:"Omelett mit Spinat",kcal:320,protein:24,carbs:5,fat:22,time:10,category:"Frühstück",ingredients:[{name:"Eier",amount:"3 Stück"},{name:"Blattspinat",amount:"50g"},{name:"Zwiebel",amount:"½ Stück"}],steps:["Zwiebel anbraten, Spinat dazu bis er einfällt.","Verquirlte Eier darüber gießen.","Bei mittlerer Hitze stocken lassen."],tags:["Veggie","Quick"]},
  {id:21,name:"Gefüllte Paprika",kcal:480,protein:38,carbs:32,fat:20,time:45,category:"Abendessen",ingredients:[{name:"Paprika",amount:"2 Stück"},{name:"Rinderhack",amount:"150g"},{name:"Reis",amount:"50g"},{name:"Tomatensoße",amount:"100ml"}],steps:["Reis vorkochen.","Hack mit Reis mischen und in Paprika füllen.","In Tomatensoße im Ofen bei 180°C 30 Min backen."],tags:["Vollwertig","Classic"]},
  {id:22,name:"Tofu-Glasnudel Pfanne",kcal:410,protein:22,carbs:55,fat:12,time:15,category:"Mittagessen",ingredients:[{name:"Tofu",amount:"200g"},{name:"Glasnudeln",amount:"80g"},{name:"Zuckerschoten",amount:"100g"},{name:"Sojasoße",amount:"3 EL"}],steps:["Nudeln mit kochendem Wasser übergießen.","Tofu in Würfeln kross braten.","Gemüse und Nudeln kurz mitbraten."],tags:["Vegan","Quick"]},
  {id:23,name:"Skyr mit Tiefkühlbeeren",kcal:310,protein:42,carbs:22,fat:1,time:2,category:"Snack",ingredients:[{name:"Skyr",amount:"400g"},{name:"TK-Blaubeeren",amount:"150g"},{name:"Zimt",amount:"nach Geschmack"}],steps:["Skyr glatt rühren.","Gefrorene Beeren unterheben.","Zimt darüber geben."],tags:["Lean","High Protein"]},
  {id:24,name:"Blumenkohl-Steaks",kcal:280,protein:12,carbs:22,fat:18,time:25,category:"Abendessen",ingredients:[{name:"Blumenkohl",amount:"1 Stück"},{name:"Tahini",amount:"2 EL"},{name:"Kichererbsen",amount:"100g"}],steps:["Blumenkohl in dicke Scheiben schneiden.","Mit Öl bepinseln und im Ofen 20 Min garen.","Mit Tahini-Dressing servieren."],tags:["Vegan","Low Cal"]},
  {id:25,name:"Selbstgemachter Veggie Burger",kcal:520,protein:25,carbs:58,fat:18,time:30,category:"Mittagessen",ingredients:[{name:"Kidneybohnen",amount:"200g"},{name:"Haferflocken",amount:"50g"},{name:"Vollkornbrötchen",amount:"1 Stück"}],steps:["Bohnen zerdrücken, mit Haferflocken binden.","Patty braten und im Brötchen belegen.","Mit Senf und Salat servieren."],tags:["Veggie","Vollwertig"]},
  {id:26,name:"Ratatouille Pfanne",kcal:240,protein:8,carbs:28,fat:12,time:30,category:"Abendessen",ingredients:[{name:"Aubergine",amount:"1 Stück"},{name:"Zucchini",amount:"1 Stück"},{name:"Paprika",amount:"1 Stück"},{name:"Tomatensoße",amount:"200ml"}],steps:["Alles Gemüse grob würfeln.","In Olivenöl anbraten.","In Tomatensoße bei kleiner Hitze 20 Min schmoren."],tags:["Vegan","Low Cal"]},
  {id:27,name:"Poke Bowl mit Räuchertofu",kcal:540,protein:28,carbs:65,fat:18,time:20,category:"Mittagessen",ingredients:[{name:"Basmatireis",amount:"80g"},{name:"Räuchertofu",amount:"150g"},{name:"Edamame",amount:"50g"},{name:"Mango",amount:"½ Stück"}],steps:["Reis kochen.","Tofu würfeln.","Gemüse und Mango kleinschneiden.","In einer Schüssel anrichten."],tags:["Vegan","Clean Eating"]},
  {id:28,name:"Lachs-Röllchen auf Reiswaffel",kcal:190,protein:18,carbs:12,fat:8,time:5,category:"Snack",ingredients:[{name:"Reiswaffeln",amount:"2 Stück"},{name:"Räucherlachs",amount:"100g"},{name:"Meerrettich",amount:"1 TL"}],steps:["Waffeln mit Meerrettich-Aufstrich bestreichen.","Lachs darauf drapieren.","Mit Pfeffer würzen."],tags:["Lean","Snack"]},
  {id:29,name:"Magerquark mit Zimt-Apfel",kcal:290,protein:32,carbs:28,fat:1,time:5,category:"Snack",ingredients:[{name:"Magerquark",amount:"250g"},{name:"Apfel",amount:"1 Stück"},{name:"Mineralwasser",amount:"Schuss"}],steps:["Quark mit Wasser glatt rühren.","Apfel würfeln und untermischen.","Großzügig mit Zimt würzen."],tags:["Lean","High Protein"]},
  {id:30,name:"Couscous-Salat",kcal:460,protein:14,carbs:62,fat:16,time:10,category:"Mittagessen",ingredients:[{name:"Couscous",amount:"100g"},{name:"Petersilie",amount:"1 Bund"},{name:"Minze",amount:"nach Geschmack"},{name:"Tomate",amount:"1 Stück"}],steps:["Couscous mit heißem Wasser quellen lassen.","Kräuter und Gemüse fein hacken.","Alles vermischen."],tags:["Vegan","Quick"]},
  {id:31,name:"Pesto-Hähnchen",kcal:490,protein:48,carbs:4,fat:32,time:20,category:"Abendessen",ingredients:[{name:"Hähnchenbrust",amount:"250g"},{name:"Pesto Rosso",amount:"2 EL"},{name:"Mozzarella light",amount:"60g"}],steps:["Hähnchen mit Pesto einstreichen.","Mozzarella darüber geben.","Im Ofen bei 200°C 15-18 Min überbacken."],tags:["Low Carb","High Protein"]},
  {id:32,name:"Hüttenkäse Bowl",kcal:320,protein:38,carbs:12,fat:14,time:5,category:"Snack",ingredients:[{name:"Hüttenkäse",amount:"400g"},{name:"Gurke",amount:"½ Stück"},{name:"Sonnenblumenkerne",amount:"15g"}],steps:["Käse in Schüssel geben.","Gurke fein würfeln.","Kerne darüber streuen."],tags:["High Protein","Quick"]},
  {id:33,name:"Edamame Snack",kcal:210,protein:18,carbs:14,fat:8,time:5,category:"Snack",ingredients:[{name:"Edamame (TK)",amount:"200g"},{name:"Meersalz",amount:"Prise"}],steps:["Edamame in Salzwasser 4 Min kochen.","Abgießen und mit grobem Salz bestreuen."],tags:["Vegan","High Protein"]},
  {id:34,name:"Protein Haferkekse",kcal:180,protein:8,carbs:22,fat:6,time:20,category:"Snack",ingredients:[{name:"Banane",amount:"2 Stück"},{name:"Haferflocken",amount:"150g"},{name:"Schoko-Drops",amount:"20g"}],steps:["Bananen zerdrücken, mit Haferflocken mit Schoko-Drops mischen.","Kleine Kekse formen, Schoko hinzufügen.","Bei 180°C 12 Min backen."],tags:["Veggie","Vollwertig"]},
  {id:35,name:"Rindersteak mit Brokkoli",kcal:440,protein:45,carbs:8,fat:24,time:15,category:"Abendessen",ingredients:[{name:"Hüftsteak",amount:"200g"},{name:"Brokkoli",amount:"250g"},{name:"Knoblauch",amount:"1 Zehe"}],steps:["Steak scharf anbraten.","Brokkoli dämpfen.","Brokkoli in Olivenöl mit Knoblauch kurz schwenken."],tags:["Paleo","High Protein"]},
  // ── Erweiterung 2026-09: mehr Auswahl, genaue Mengen für die Einkaufsliste ──
  {id:101,name:"Skyr-Bowl mit Beeren",kcal:390,protein:38,carbs:42,fat:6,time:5,category:"Frühstück",ingredients:[{name:"Skyr",amount:"300g"},{name:"Beerenmischung (TK)",amount:"100g"},{name:"Haferflocken",amount:"30g"},{name:"Honig",amount:"1 TL"}],steps:["Skyr in eine Schüssel geben.","Beeren (aufgetaut) und Haferflocken darüber.","Mit Honig beträufeln."],tags:["High Protein","Schnell","Vegetarisch"]},
  {id:102,name:"Rührei mit Vollkornbrot",kcal:450,protein:30,carbs:32,fat:21,time:10,category:"Frühstück",ingredients:[{name:"Eier",amount:"4 Stück"},{name:"Vollkornbrot",amount:"2 Scheiben"},{name:"Schnittlauch",amount:"1 Bund"},{name:"Butter",amount:"5g"}],steps:["Eier verquirlen, salzen, pfeffern.","In Butter bei mittlerer Hitze stocken lassen.","Mit Schnittlauch auf dem Brot servieren."],tags:["High Protein","Schnell","Vegetarisch"]},
  {id:103,name:"Protein-Porridge Schoko",kcal:480,protein:40,carbs:55,fat:10,time:8,category:"Frühstück",ingredients:[{name:"Haferflocken",amount:"70g"},{name:"Milch (1,5%)",amount:"250ml"},{name:"Proteinpulver Schoko",amount:"30g"},{name:"Banane",amount:"1 Stück"}],steps:["Haferflocken mit Milch 4 Min köcheln.","Vom Herd nehmen, Proteinpulver einrühren.","Mit Bananenscheiben toppen."],tags:["High Protein","Vegetarisch","Meal Prep"]},
  {id:104,name:"Hüttenkäse-Toast mit Tomate",kcal:330,protein:26,carbs:34,fat:8,time:5,category:"Frühstück",ingredients:[{name:"Hüttenkäse",amount:"200g"},{name:"Vollkorntoast",amount:"2 Scheiben"},{name:"Tomate",amount:"1 Stück"},{name:"Basilikum",amount:"1 Bund"}],steps:["Toast rösten.","Hüttenkäse daraufstreichen.","Tomatenscheiben und Basilikum drauf, salzen."],tags:["High Protein","Schnell","Vegetarisch"]},
  {id:105,name:"Omelett mit Spinat & Feta",kcal:410,protein:32,carbs:5,fat:29,time:10,category:"Frühstück",ingredients:[{name:"Eier",amount:"3 Stück"},{name:"Blattspinat",amount:"80g"},{name:"Feta",amount:"50g"},{name:"Olivenöl",amount:"1 TL"}],steps:["Spinat in Öl zusammenfallen lassen.","Verquirlte Eier darüber geben.","Feta darüberbröseln, zuklappen."],tags:["Low Carb","High Protein","Vegetarisch"]},
  {id:106,name:"Chicken Burrito Bowl",kcal:620,protein:48,carbs:68,fat:15,time:25,category:"Mittagessen",ingredients:[{name:"Hähnchenbrust",amount:"180g"},{name:"Reis",amount:"80g"},{name:"Kidneybohnen (Dose)",amount:"100g"},{name:"Mais (Dose)",amount:"60g"},{name:"Paprika",amount:"1 Stück"},{name:"Salsa",amount:"50g"}],steps:["Reis kochen.","Hähnchen würzen (Paprika, Kreuzkümmel) und braten.","Bohnen, Mais, Paprika dazu.","Alles in einer Schüssel anrichten, Salsa drauf."],tags:["High Protein","Meal Prep"]},
  {id:107,name:"Thunfisch-Nudelsalat",kcal:540,protein:42,carbs:62,fat:12,time:15,category:"Mittagessen",ingredients:[{name:"Vollkornnudeln",amount:"80g"},{name:"Thunfisch (Dose, Wasser)",amount:"150g"},{name:"Magerjoghurt",amount:"100g"},{name:"Gurke",amount:"0.5 Stück"},{name:"Mais (Dose)",amount:"50g"}],steps:["Nudeln kochen und abkühlen lassen.","Thunfisch, Gurke, Mais untermischen.","Mit Joghurt, Salz, Pfeffer anmachen."],tags:["High Protein","Meal Prep"]},
  {id:108,name:"Linsen-Curry",kcal:520,protein:26,carbs:72,fat:12,time:25,category:"Mittagessen",ingredients:[{name:"Rote Linsen",amount:"100g"},{name:"Kokosmilch (light)",amount:"100ml"},{name:"Gehackte Tomaten (Dose)",amount:"200g"},{name:"Zwiebel",amount:"1 Stück"},{name:"Currypulver",amount:"1 TL"},{name:"Reis",amount:"50g"}],steps:["Zwiebel andünsten, Curry kurz mitrösten.","Linsen, Tomaten, Kokosmilch und 200 ml Wasser dazu.","15 Min köcheln, mit Reis servieren."],tags:["Vegan","Ballaststoffe","Meal Prep"]},
  {id:109,name:"Putenhack-Bolognese",kcal:590,protein:50,carbs:66,fat:12,time:25,category:"Abendessen",ingredients:[{name:"Putenhack",amount:"200g"},{name:"Vollkornspaghetti",amount:"90g"},{name:"Passierte Tomaten",amount:"250ml"},{name:"Zwiebel",amount:"1 Stück"},{name:"Knoblauch",amount:"1 Zehe"}],steps:["Zwiebel und Knoblauch anbraten, Hack krümelig braten.","Tomaten dazu, 15 Min köcheln, würzen.","Mit Spaghetti servieren."],tags:["High Protein","Low Fat"]},
  {id:110,name:"Lachs-Poke-Bowl",kcal:610,protein:36,carbs:62,fat:22,time:20,category:"Mittagessen",ingredients:[{name:"Lachs (Sushi-Qualität)",amount:"150g"},{name:"Sushireis",amount:"80g"},{name:"Edamame (TK)",amount:"60g"},{name:"Avocado",amount:"0.5 Stück"},{name:"Gurke",amount:"0.5 Stück"},{name:"Sojasauce",amount:"1 EL"}],steps:["Reis kochen und abkühlen lassen.","Lachs würfeln, mit Sojasauce marinieren.","Alles in einer Schüssel anrichten."],tags:["Omega-3","High Protein"]},
  {id:111,name:"Hähnchen-Gemüse-Pfanne",kcal:430,protein:46,carbs:22,fat:16,time:20,category:"Abendessen",ingredients:[{name:"Hähnchenbrust",amount:"200g"},{name:"Zucchini",amount:"1 Stück"},{name:"Paprika",amount:"1 Stück"},{name:"Champignons",amount:"150g"},{name:"Olivenöl",amount:"1 EL"},{name:"Sojasauce",amount:"1 EL"}],steps:["Hähnchen in Streifen scharf anbraten.","Gemüse dazu und 8 Min mitbraten.","Mit Sojasauce abschmecken."],tags:["Low Carb","High Protein"]},
  {id:112,name:"Chili con Carne (Meal Prep)",kcal:560,protein:44,carbs:48,fat:20,time:40,category:"Abendessen",ingredients:[{name:"Rinderhack (mager)",amount:"150g"},{name:"Kidneybohnen (Dose)",amount:"120g"},{name:"Gehackte Tomaten (Dose)",amount:"200g"},{name:"Mais (Dose)",amount:"50g"},{name:"Zwiebel",amount:"1 Stück"},{name:"Chilipulver",amount:"1 TL"}],steps:["Hack mit Zwiebel anbraten.","Tomaten, Bohnen, Mais und Gewürze dazu.","30 Min köcheln lassen – hält 4 Tage im Kühlschrank."],tags:["High Protein","Meal Prep"]},
  {id:113,name:"Ofenkartoffel mit Kräuterquark",kcal:470,protein:30,carbs:66,fat:8,time:45,category:"Abendessen",ingredients:[{name:"Kartoffeln",amount:"400g"},{name:"Magerquark",amount:"200g"},{name:"Schnittlauch",amount:"1 Bund"},{name:"Olivenöl",amount:"1 TL"}],steps:["Kartoffeln halbieren, mit Öl einreiben, 35 Min bei 200 °C backen.","Quark mit Kräutern, Salz, Pfeffer verrühren.","Zusammen servieren."],tags:["Vegetarisch","High Protein","Günstig"]},
  {id:114,name:"Garnelen mit Zucchini-Nudeln",kcal:320,protein:38,carbs:12,fat:13,time:15,category:"Abendessen",ingredients:[{name:"Garnelen (TK)",amount:"200g"},{name:"Zucchini",amount:"2 Stück"},{name:"Knoblauch",amount:"2 Zehen"},{name:"Olivenöl",amount:"1 EL"},{name:"Zitrone",amount:"0.5 Stück"}],steps:["Zucchini spiralisieren.","Garnelen mit Knoblauch in Öl 3 Min braten.","Zucchini 2 Min mitschwenken, mit Zitrone abschmecken."],tags:["Low Carb","High Protein","Schnell"]},
  {id:115,name:"Tofu-Erdnuss-Stir-Fry",kcal:540,protein:32,carbs:48,fat:24,time:20,category:"Abendessen",ingredients:[{name:"Tofu natur",amount:"200g"},{name:"Brokkoli",amount:"150g"},{name:"Reisnudeln",amount:"60g"},{name:"Erdnussbutter",amount:"1 EL"},{name:"Sojasauce",amount:"2 EL"}],steps:["Tofu würfeln und knusprig braten.","Brokkoli mitbraten, Nudeln garen.","Erdnussbutter mit Sojasauce und etwas Wasser verrühren, alles mischen."],tags:["Vegan","High Protein"]},
  {id:116,name:"Wraps mit Pute & Frischkäse",kcal:480,protein:38,carbs:44,fat:15,time:10,category:"Mittagessen",ingredients:[{name:"Vollkorn-Wraps",amount:"2 Stück"},{name:"Putenbrust-Aufschnitt",amount:"100g"},{name:"Frischkäse light",amount:"50g"},{name:"Salat",amount:"0.5 Stück"},{name:"Tomate",amount:"1 Stück"}],steps:["Wraps mit Frischkäse bestreichen.","Pute, Salat und Tomate drauf.","Fest einrollen und halbieren."],tags:["High Protein","Schnell"]},
  {id:117,name:"Griechischer Salat mit Hähnchen",kcal:450,protein:42,carbs:12,fat:25,time:15,category:"Mittagessen",ingredients:[{name:"Hähnchenbrust",amount:"150g"},{name:"Gurke",amount:"0.5 Stück"},{name:"Tomate",amount:"2 Stück"},{name:"Feta",amount:"50g"},{name:"Oliven",amount:"30g"},{name:"Olivenöl",amount:"1 EL"}],steps:["Hähnchen braten und in Streifen schneiden.","Gemüse würfeln, Feta und Oliven dazu.","Mit Öl, Salz und Oregano anmachen."],tags:["Low Carb","High Protein"]},
  {id:118,name:"Protein-Pfannkuchen",kcal:420,protein:36,carbs:44,fat:10,time:15,category:"Frühstück",ingredients:[{name:"Haferflocken",amount:"50g"},{name:"Eier",amount:"2 Stück"},{name:"Magerquark",amount:"100g"},{name:"Banane",amount:"1 Stück"},{name:"Proteinpulver",amount:"15g"}],steps:["Alles fein pürieren.","Kleine Pfannkuchen in beschichteter Pfanne ausbacken.","Mit Beeren servieren."],tags:["High Protein","Vegetarisch"]},
  {id:119,name:"Quark-Beeren-Dessert",kcal:260,protein:30,carbs:26,fat:2,time:3,category:"Snack",ingredients:[{name:"Magerquark",amount:"250g"},{name:"Himbeeren (TK)",amount:"100g"},{name:"Honig",amount:"1 TL"}],steps:["Quark glatt rühren.","Himbeeren unterheben, süßen."],tags:["High Protein","Schnell","Vegetarisch"]},
  {id:120,name:"Reiswaffeln mit Erdnussbutter",kcal:240,protein:8,carbs:28,fat:11,time:2,category:"Snack",ingredients:[{name:"Reiswaffeln",amount:"3 Stück"},{name:"Erdnussbutter",amount:"1 EL"},{name:"Banane",amount:"0.5 Stück"}],steps:["Waffeln mit Erdnussbutter bestreichen.","Bananenscheiben drauf."],tags:["Pre-Workout","Schnell","Vegan"]},
  {id:121,name:"Hähnchen-Reis-Meal-Prep",kcal:560,protein:50,carbs:60,fat:11,time:40,category:"Mittagessen",ingredients:[{name:"Hähnchenbrust",amount:"200g"},{name:"Basmatireis",amount:"80g"},{name:"Brokkoli",amount:"150g"},{name:"Karotten",amount:"1 Stück"},{name:"Teriyakisauce",amount:"1 EL"}],steps:["Reis für alle Portionen kochen.","Hähnchen im Ofen bei 200 °C 20 Min garen.","Gemüse dämpfen, alles auf Dosen verteilen."],tags:["Meal Prep","High Protein"]},
  {id:122,name:"Kichererbsen-Salat",kcal:430,protein:20,carbs:48,fat:16,time:10,category:"Mittagessen",ingredients:[{name:"Kichererbsen (Dose)",amount:"200g"},{name:"Paprika",amount:"1 Stück"},{name:"Rote Zwiebel",amount:"0.5 Stück"},{name:"Petersilie",amount:"1 Bund"},{name:"Olivenöl",amount:"1 EL"},{name:"Zitrone",amount:"0.5 Stück"}],steps:["Kichererbsen abspülen.","Gemüse und Kräuter klein schneiden.","Mit Öl, Zitrone, Salz mischen."],tags:["Vegan","Ballaststoffe","Schnell"]},
  {id:123,name:"Rinderhack-Süßkartoffel-Pfanne",kcal:580,protein:40,carbs:50,fat:22,time:25,category:"Abendessen",ingredients:[{name:"Rinderhack (mager)",amount:"170g"},{name:"Süßkartoffel",amount:"250g"},{name:"Paprika",amount:"1 Stück"},{name:"Zwiebel",amount:"1 Stück"},{name:"Olivenöl",amount:"1 TL"}],steps:["Süßkartoffel würfeln und 10 Min braten.","Hack und Zwiebel dazu.","Paprika zugeben und würzen."],tags:["High Protein","Glutenfrei"]},
  {id:124,name:"Overnight Chia-Pudding",kcal:340,protein:22,carbs:30,fat:14,time:5,category:"Frühstück",ingredients:[{name:"Chiasamen",amount:"30g"},{name:"Sojadrink",amount:"200ml"},{name:"Proteinpulver Vanille",amount:"20g"},{name:"Mango",amount:"100g"}],steps:["Chia, Sojadrink und Protein verrühren.","Über Nacht quellen lassen.","Mit Mango toppen."],tags:["Vegan","Meal Prep"]},
  {id:125,name:"Protein-Shake Recovery",kcal:350,protein:35,carbs:40,fat:5,time:2,category:"Snack",ingredients:[{name:"Proteinpulver",amount:"30g"},{name:"Milch (1,5%)",amount:"300ml"},{name:"Banane",amount:"1 Stück"}],steps:["Alles im Mixer oder Shaker mischen."],tags:["Post-Workout","High Protein","Schnell"]}
];

const CAT_COLORS={"Frühstück":"#FFD166","Mittagessen":"#FF6B35","Abendessen":"#A78BFA","Snack":"#00D9C0"};

// ─── Ernährung: Mengen, Produkte, Portionen ──────────────────────────────────
// "500 ml", "0,5 l", "45 g", "6 x 0,33 l", "1 x 45 g" → { value, unit: "g"|"ml", count }
const parseQty = (str) => {
  if (str == null) return null;
  const s = String(str).toLowerCase().replace(/½/g, "0.5").replace(/¼/g, "0.25").replace(/¾/g, "0.75").replace(",", ".").replace(/\s+/g, " ").trim();
  let count = 1;
  const multi = s.match(/(\d+)\s*[x×]\s*/);
  if (multi) count = parseInt(multi[1]) || 1;
  const m = s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|mg|l|ml|cl|dl|el|tl|stück|stk|scheibe|scheiben|zehe|zehen)(?![a-zäöü])/);
  if (!m) {
    const n = s.match(/^(\d+(?:\.\d+)?)$/); if (n) return { value: parseFloat(n[1]), unit: "g", count };
    const w = s.match(/^(\d+(?:\.\d+)?)\s*([a-zäöü]+)/); // "1 Bund", "2 Dosen", "1 Packung"
    if (w) { const map = { dosen: "Dose", packungen: "Packung", pck: "Packung", becher: "Becher", gläser: "Glas" }; const u = map[w[2]] || (w[2][0].toUpperCase() + w[2].slice(1)); return { value: parseFloat(w[1]), unit: u, count }; }
    return null;
  }
  let v = parseFloat(m[1]); const u = m[2];
  if (u === "kg") return { value: v * 1000, unit: "g", count };
  if (u === "mg") return { value: v / 1000, unit: "g", count };
  if (u === "g" || u === "gr") return { value: v, unit: "g", count };
  if (u === "l") return { value: v * 1000, unit: "ml", count };
  if (u === "cl") return { value: v * 10, unit: "ml", count };
  if (u === "dl") return { value: v * 100, unit: "ml", count };
  if (u === "ml") return { value: v, unit: "ml", count };
  if (u === "el") return { value: v, unit: "EL", count };
  if (u === "tl") return { value: v, unit: "TL", count };
  if (/zehe/.test(u)) return { value: v, unit: "Zehe", count };
  if (/scheibe/.test(u)) return { value: v, unit: "Scheibe", count };
  return { value: v, unit: "Stück", count };
};
const fmtAmount = (v, unit) => {
  if (v == null) return "";
  if (unit === "g" && v >= 1000) return `${Math.round(v / 100) / 10} kg`;
  if (unit === "ml" && v >= 1000) return `${Math.round(v / 100) / 10} l`;
  const r = Math.round(v * 10) / 10;
  return `${String(r).replace(".", ",")} ${unit}`;
};
const r1 = (x) => Math.round((x || 0) * 10) / 10;
const macrosFor = (per100, amount) => {
  const f = (amount || 0) / 100;
  return { calories: Math.round((per100.kcal || 0) * f), protein: r1(per100.protein * f), carbs: r1(per100.carbs * f), fat: r1(per100.fat * f), sugar: r1((per100.sugar || 0) * f) };
};
const isDrinkProduct = (p) => {
  const q = parseQty(p.quantity);
  if (q?.unit === "ml") return true;
  if ((p.product_quantity_unit || "").toLowerCase() === "ml") return true;
  return (p.categories_tags || []).some(t => /beverages|drinks|getranke|getränke|waters|juices|sodas|milks/.test(t));
};
// Open-Food-Facts-Produkt → einheitliches Produkt mit Nährwerten pro 100 g/ml und Portionsinfos
const offToProduct = (p, barcode) => {
  const n = p.nutriments || {};
  const kcal = n["energy-kcal_100g"] ?? n["energy-kcal"] ?? (n["energy-kj_100g"] ? n["energy-kj_100g"] / 4.184 : (n.energy_100g ? n.energy_100g / 4.184 : 0));
  const unit = isDrinkProduct(p) ? "ml" : "g";
  const pkg = parseQty(p.quantity);
  const pkgAmount = p.product_quantity ? parseFloat(p.product_quantity) : (pkg && (pkg.unit === "g" || pkg.unit === "ml") ? pkg.value : null);
  const perUnitOfMulti = pkg && pkg.count > 1 && (pkg.unit === "g" || pkg.unit === "ml") ? pkg.value : null;
  const serving = p.serving_quantity ? parseFloat(p.serving_quantity) : (parseQty(p.serving_size)?.value || null);
  const name = p.product_name_de || p.product_name || p.generic_name_de || p.generic_name || "Unbekanntes Produkt";
  return {
    name, brand: (p.brands || "").split(",")[0].trim(), barcode: barcode || p.code || null,
    image: p.image_front_small_url || p.image_small_url || p.image_url || null,
    unit, nutriscore: (p.nutriscore_grade || "").toUpperCase().replace(/[^A-E]/g, "") || null,
    per100: { kcal: Math.round(kcal || 0), protein: r1(n.proteins_100g), carbs: r1(n.carbohydrates_100g), fat: r1(n.fat_100g), sugar: r1(n.sugars_100g), fiber: r1(n.fiber_100g), salt: r1(n.salt_100g) },
    packageAmount: perUnitOfMulti || pkgAmount || null, packageLabel: p.quantity || null,
    servingAmount: serving && serving > 0 ? serving : null, servingLabel: p.serving_size || null,
  };
};
// Lebensmittel aus der lokalen Liste / Favoriten → Produkt. "(100g)" im Namen = Werte pro 100 g, sonst pro Stück.
const foodToProduct = (f) => {
  if (f.per100) return f;
  const m = /\((\d+)\s*(g|ml)\)/i.exec(f.name || "");
  if (m) {
    const base = parseFloat(m[1]); const k = 100 / base;
    return { name: f.name.replace(/\s*\(\d+\s*(g|ml)\)/i, ""), unit: m[2].toLowerCase(), per100: { kcal: Math.round(f.calories * k), protein: r1(f.protein * k), carbs: r1(f.carbs * k), fat: r1(f.fat * k) }, servingAmount: null, packageAmount: null, image: f.image || null };
  }
  // Stückware: 1 Stück = "100 Einheiten" → Portionsrechnung über "Stück"
  return { name: f.name, unit: "Stück", per100: { kcal: f.calories * 100, protein: f.protein * 100, carbs: f.carbs * 100, fat: f.fat * 100 }, pieceBased: true, image: f.image || null };
};
const portionOptions = (prod) => {
  if (prod.pieceBased) return [{ label: "½ Stück", amount: 0.5 }, { label: "1 Stück", amount: 1 }, { label: "2 Stück", amount: 2 }, { label: "3 Stück", amount: 3 }];
  const u = prod.unit, opts = [];
  const isDrink = u === "ml";
  if (prod.servingAmount) {
    // "1 Riegel (45 g)" aus der Packungsangabe übernehmen, sonst "1 Portion (…)"
    const word = /^\s*1\s+([A-Za-zÄÖÜäöüß-]{3,20})/.exec(prod.servingLabel || "");
    const EN = { can: "Dose", bottle: "Flasche", bar: "Riegel", piece: "Stück", pieces: "Stück", slice: "Scheibe", serving: "Portion", cup: "Becher", glass: "Glas", pack: "Packung", packet: "Packung", portion: "Portion", stueck: "Stück" };
    const w = word && !/^(g|ml|gramm)$/i.test(word[1]) ? word[1] : null;
    const noun = w ? (EN[w.toLowerCase()] || (w[0].toUpperCase() + w.slice(1))) : "Portion";
    opts.push({ label: `1 ${noun} (${fmtAmount(prod.servingAmount, u)})`, amount: prod.servingAmount, primary: true });
  }
  if (prod.packageAmount && prod.packageAmount !== prod.servingAmount) {
    const noun = isDrink ? (prod.packageAmount <= 500 ? "Flasche/Dose" : "Flasche") : (prod.packageAmount <= 80 ? "Riegel/Stück" : "Packung");
    opts.push({ label: `Ganze ${noun} (${fmtAmount(prod.packageAmount, u)})`, amount: prod.packageAmount, primary: !prod.servingAmount });
    if (prod.packageAmount >= (isDrink ? 200 : 100)) opts.push({ label: `½ ${isDrink ? "Flasche" : "Packung"} (${fmtAmount(prod.packageAmount / 2, u)})`, amount: prod.packageAmount / 2 });
  }
  const std = isDrink ? [200, 250, 330, 500] : [30, 50, 100, 150, 200];
  std.forEach(a => { if (!opts.some(o => Math.abs(o.amount - a) < 1)) opts.push({ label: fmtAmount(a, u), amount: a }); });
  return opts.slice(0, 7);
};
const mealTypeByTime = () => { const h = new Date().getHours(); return h < 11 ? "Frühstück" : h < 15 ? "Mittagessen" : h < 17 ? "Snack" : h < 22 ? "Abendessen" : "Snack"; };
const MEAL_GROUPS = ["Frühstück", "Mittagessen", "Abendessen", "Snack", "Sonstige"];

// Overlays direkt an <body> hängen: Eltern mit transform (z. B. .fadeIn) würden position:fixed sonst verschieben
const ToBody = ({ children }) => ReactDOM.createPortal(children, document.body);

function PortionSheet({ product, initialAmount, initialMealType, editing, onSave, onClose, isFav, onToggleFav, isMobile }) {
  const opts = portionOptions(product);
  const def = initialAmount ?? (opts.find(o => o.primary)?.amount ?? (product.pieceBased ? 1 : 100));
  const [amount, setAmount] = useState(def);
  const [custom, setCustom] = useState("");
  const [count, setCount] = useState(1);
  const [mealType, setMealType] = useState(initialMealType || mealTypeByTime());
  const u = product.unit;
  const total = (parseFloat(String(custom).replace(",", ".")) || amount) * (custom ? 1 : count);
  // Stückware: per100 enthält die Werte pro Stück ×100 → macrosFor(per100, Stückzahl) = Werte pro Stück × Anzahl
  const m = macrosFor(product.per100, total);
  const chip = (on) => ({ padding: "9px 12px", borderRadius: 11, fontSize: 13, fontWeight: 700, cursor: "pointer", border: `1px solid ${on ? "#FF6B35" : "rgba(255,255,255,0.1)"}`, background: on ? "rgba(255,107,53,0.15)" : "rgba(255,255,255,0.04)", color: on ? "#FF8C60" : "#ccc", whiteSpace: "nowrap" });
  const ns = { A: "#038141", B: "#85BB2F", C: "#FECB02", D: "#EE8100", E: "#E63E11" };
  return (<ToBody>
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div className="dropIn" onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", background: "linear-gradient(170deg,#17171E,#0D0D0F)", border: "1px solid rgba(255,255,255,0.08)", borderBottom: "none", borderRadius: "24px 24px 0 0", padding: "18px 16px calc(18px + env(safe-area-inset-bottom))" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: 14, background: "#fff", flexShrink: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {product.image ? <img src={product.image} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span style={{ fontSize: 30 }}>{u === "ml" ? "🥤" : "🍽️"}</span>}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#F0EDE8", lineHeight: 1.25 }}>{product.name}</div>
            <div style={{ fontSize: 12, color: "#888", marginTop: 3, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {product.brand && <span>{product.brand}</span>}
              {product.packageLabel && <span>· {product.packageLabel}</span>}
              {product.nutriscore && <span style={{ background: ns[product.nutriscore], color: "#fff", fontWeight: 900, borderRadius: 5, padding: "1px 6px", fontSize: 11 }}>Nutri-Score {product.nutriscore}</span>}
            </div>
          </div>
          {onToggleFav && <button onClick={onToggleFav} aria-label="Favorit" style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: isFav ? "#FFD166" : "#444" }}>{isFav ? "★" : "☆"}</button>}
        </div>

        <div style={{ fontSize: 11, fontWeight: 800, color: "#777", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>Wie viel?</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          {opts.map(o => <button key={o.label} style={chip(!custom && Math.abs(amount - o.amount) < 0.01)} onClick={() => { setAmount(o.amount); setCustom(""); }}>{o.label}</button>)}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
          {!custom && <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 11, padding: 4 }}>
            <button onClick={() => setCount(c => Math.max(0.5, c - (c > 1 ? 1 : 0.5)))} style={{ ...chip(false), padding: "6px 12px" }}>−</button>
            <span style={{ minWidth: 34, textAlign: "center", fontWeight: 800, color: "#F0EDE8" }}>×{String(count).replace(".", ",")}</span>
            <button onClick={() => setCount(c => c < 1 ? 1 : c + 1)} style={{ ...chip(false), padding: "6px 12px" }}>+</button>
          </div>}
          <div style={{ flex: 1, minWidth: 150, display: "flex", alignItems: "center", gap: 6 }}>
            <input inputMode="decimal" value={custom} onChange={e => setCustom(e.target.value.replace(/[^\d.,]/g, ""))} placeholder={`Eigene Menge, z. B. ${u === "ml" ? "250" : product.pieceBased ? "1,5" : "80"}`} style={{ ...s.inp, margin: 0, flex: 1, fontSize: 16 }} />
            <span style={{ color: "#888", fontSize: 13, fontWeight: 700 }}>{u}</span>
          </div>
        </div>

        <div style={{ background: "rgba(255,107,53,0.07)", border: "1px solid rgba(255,107,53,0.2)", borderRadius: 16, padding: 14, marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
            <span style={{ fontSize: 12, color: "#aaa" }}>{fmtAmount(total, u)}</span>
            <span style={{ fontSize: 26, fontWeight: 900, color: "#FF6B35", fontFamily: "'DM Sans',sans-serif" }}>{m.calories} <span style={{ fontSize: 13, color: "#aaa" }}>kcal</span></span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
            {[["Protein", m.protein, "#00D9C0"], ["Kohlenh.", m.carbs, "#FFD166"], ["Fett", m.fat, "#A78BFA"]].map(([l, v, c]) => (
              <div key={l} style={{ background: "rgba(0,0,0,0.25)", borderRadius: 10, padding: "8px 6px", textAlign: "center" }}>
                <div style={{ fontWeight: 800, color: c, fontSize: 16 }}>{String(v).replace(".", ",")} g</div><div style={{ fontSize: 10, color: "#777" }}>{l}</div>
              </div>))}
          </div>
          {!product.pieceBased && <div style={{ fontSize: 11, color: "#666", marginTop: 8 }}>pro 100 {u}: {product.per100.kcal} kcal · {product.per100.protein} g P · {product.per100.carbs} g KH{product.per100.sugar ? ` (${product.per100.sugar} g Zucker)` : ""} · {product.per100.fat} g F</div>}
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
          {MEAL_GROUPS.map(g => <button key={g} style={{ ...chip(mealType === g), padding: "7px 11px", fontSize: 12 }} onClick={() => setMealType(g)}>{g}</button>)}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button style={{ ...s.secBtn, flex: 1, justifyContent: "center" }} onClick={onClose}>Abbrechen</button>
          <button style={{ ...s.primaryBtn, flex: 2, justifyContent: "center" }} disabled={!total} onClick={() => onSave({ ...m, amount: r1(total), unit: u, mealType })}>{editing ? "Speichern" : "Hinzufügen"}</button>
        </div>
      </div>
    </div>
  </ToBody>);
}

// Unbekannter Barcode → Produkt einmal selbst anlegen (Werte von der Packung, pro 100 g/ml)
function NewProductSheet({ barcode, onSave, onClose }) {
  const [f, setF] = useState({ name: "", brand: "", unit: "g", kcal: "", protein: "", carbs: "", fat: "", sugar: "", pkg: "", serving: "" });
  const num = (v) => parseFloat(String(v).replace(",", ".")) || 0;
  const set = (k) => (e) => setF(x => ({ ...x, [k]: e.target.value }));
  const save = () => {
    if (!f.name.trim() || !f.kcal) return;
    onSave({ name: f.name.trim(), brand: f.brand.trim(), barcode, unit: f.unit, image: null, per100: { kcal: Math.round(num(f.kcal)), protein: num(f.protein), carbs: num(f.carbs), fat: num(f.fat), sugar: num(f.sugar) }, packageAmount: num(f.pkg) || null, packageLabel: f.pkg ? `${f.pkg} ${f.unit}` : null, servingAmount: num(f.serving) || null });
  };
  const inp = { ...s.inp, margin: 0, fontSize: 16 };
  return (<ToBody>
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div className="dropIn" onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", background: "linear-gradient(170deg,#17171E,#0D0D0F)", border: "1px solid rgba(255,255,255,0.08)", borderBottom: "none", borderRadius: "24px 24px 0 0", padding: "18px 16px calc(18px + env(safe-area-inset-bottom))" }}>
        <div style={{ fontWeight: 800, fontSize: 17, color: "#F0EDE8" }}>📝 Neues Produkt</div>
        <div style={{ fontSize: 12, color: "#888", margin: "4px 0 14px" }}>Barcode {barcode} – Werte von der Packung abtippen. Danach wird es bei jedem Scan sofort erkannt.</div>
        <div style={{ display: "grid", gap: 8 }}>
          <input style={inp} placeholder="Produktname *" value={f.name} onChange={set("name")} />
          <input style={inp} placeholder="Marke (optional)" value={f.brand} onChange={set("brand")} />
          <div style={{ display: "flex", gap: 6 }}>{[["g", "Fest (g)"], ["ml", "Getränk (ml)"]].map(([u, l]) => <button key={u} onClick={() => setF(x => ({ ...x, unit: u }))} style={{ flex: 1, padding: 10, borderRadius: 10, cursor: "pointer", fontWeight: 700, border: `1px solid ${f.unit === u ? "#FF6B35" : "rgba(255,255,255,0.1)"}`, background: f.unit === u ? "rgba(255,107,53,0.15)" : "transparent", color: f.unit === u ? "#FF8C60" : "#aaa" }}>{l}</button>)}</div>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#777", textTransform: "uppercase", marginTop: 6 }}>Nährwerte pro 100 {f.unit}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
            {[["kcal", "Kalorien (kcal) *"], ["protein", "Eiweiß (g)"], ["carbs", "Kohlenhydrate (g)"], ["sugar", "davon Zucker (g)"], ["fat", "Fett (g)"]].map(([k, l]) => <input key={k} style={inp} inputMode="decimal" placeholder={l} value={f[k]} onChange={set(k)} />)}
          </div>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#777", textTransform: "uppercase", marginTop: 6 }}>Packung (für Mengenvorschläge)</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
            <input style={inp} inputMode="decimal" placeholder={`Inhalt, z. B. ${f.unit === "ml" ? "500" : "45"}`} value={f.pkg} onChange={set("pkg")} />
            <input style={inp} inputMode="decimal" placeholder="Portion (optional)" value={f.serving} onChange={set("serving")} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button style={{ ...s.secBtn, flex: 1, justifyContent: "center" }} onClick={onClose}>Abbrechen</button>
          <button style={{ ...s.primaryBtn, flex: 2, justifyContent: "center", opacity: f.name.trim() && f.kcal ? 1 : 0.5 }} onClick={save}>Speichern & eintragen</button>
        </div>
      </div>
    </div>
  </ToBody>);
}

// Barcode-Scanner → src/modules/barcode-scanner.jsx
