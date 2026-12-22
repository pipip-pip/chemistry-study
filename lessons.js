/* Beginner chemistry lessons.
 * Each lesson: { id, symbol (its tile on the Lessons page),
 *   read (pages to read in Chemistry For Dummies: [{ ch, from, to }], printed page numbers checked in the book), title, tagline, plain: [paragraphs], beauty: [paragraphs],
 *   points: [key points], terms: [[word, meaning]], cards: [{ q, a }] }.
 * Plain words come first, then the chemistry word. Every lesson has a beauty example.
 * The cards go into the review deck automatically (their id is "lessonId:index",
 * so add new cards at the END of a list, or saved review progress moves to the wrong card).
 */
const LESSONS = [
  {
    id: 'atoms',
    symbol: 'At',
    read: [{ ch: 4, from: 54, to: 60 }, { ch: 5, from: 78, to: 86 }],
    title: 'Atoms and elements',
    tagline: 'The tiny building blocks of everything',
    plain: [
      'Everything you can touch is made of tiny pieces called atoms. They are far too small to see, even with an ordinary microscope.',
      'An element is a substance made of only one kind of atom. Gold, oxygen and zinc are elements. There are 118 known elements, and they are all listed in the periodic table.',
    ],
    beauty: [
      'Mineral sunscreen uses zinc oxide and titanium dioxide. Zinc oxide is made of two elements, zinc (Zn) and oxygen (O). Titanium dioxide is made of titanium (Ti) and oxygen.',
      'Gold leaf in a luxury face mask is the element gold (Au) on its own. That is rare: in skincare, most elements are joined to other elements.',
    ],
    points: [
      'An atom has a tiny centre (the nucleus) made of protons and neutrons. Electrons move around the outside.',
      'The number of protons decides which element an atom is: 1 proton is hydrogen, 6 is carbon, 8 is oxygen.',
      'Every element has a symbol of one or two letters, like H, C, O, Zn and Ti. The first letter is always a capital.',
    ],
    terms: [
      ['Atom', 'The smallest piece of an element that is still that element.'],
      ['Element', 'A substance made of only one kind of atom.'],
      ['Nucleus', 'The tiny centre of an atom, holding the protons and neutrons.'],
      ['Proton', 'A particle in the nucleus with a positive (+) charge.'],
      ['Neutron', 'A particle in the nucleus with no charge.'],
      ['Electron', 'A very light particle with a negative (−) charge that moves around the nucleus.'],
      ['Periodic table', 'The chart that lists every element in order of its number of protons.'],
    ],
    cards: [
      { q: 'What is an element?', a: 'A substance made of only one kind of atom.' },
      { q: 'What decides which element an atom is?', a: 'The number of protons in its nucleus.' },
      { q: 'Which two elements make up zinc oxide, used in mineral sunscreen?', a: 'Zinc (Zn) and oxygen (O).' },
      { q: 'Where are the electrons in an atom?', a: 'Moving around the outside of the nucleus.' },
    ],
  },
  {
    id: 'compounds',
    symbol: 'Mo',
    read: [{ ch: 13, from: 200, to: 210 }, { ch: 14, from: 215, to: 220 }],
    title: 'Molecules and compounds',
    tagline: 'When atoms join together',
    plain: [
      'Atoms can hold on to each other with chemical bonds. A group of atoms held together like this is a molecule.',
      'When a substance is made of two or more different elements chemically joined, it is a compound. A chemical formula shows which atoms are in it and how many.',
    ],
    beauty: [
      'Water, H₂O, is the first ingredient in most creams. Each water molecule has 2 hydrogen atoms and 1 oxygen atom.',
      'Glycerin (glycerol), a moisturising ingredient, is C₃H₈O₃: 3 carbon, 8 hydrogen and 3 oxygen atoms in each molecule.',
    ],
    points: [
      'In a formula, the small number after a symbol counts the atoms of that element. No number means 1.',
      'A compound behaves differently from the elements it is made of. Hydrogen and oxygen are gases, but water is a liquid at room temperature.',
      'Every compound is made of molecules or of joined atoms, but not every molecule is a compound: O₂ contains only oxygen, so it is an element.',
    ],
    terms: [
      ['Chemical bond', 'The force that holds atoms together.'],
      ['Molecule', 'Two or more atoms held together by chemical bonds.'],
      ['Compound', 'A substance made of two or more different elements chemically joined.'],
      ['Chemical formula', 'Letters and numbers that show which atoms are in a substance, and how many, like H₂O.'],
    ],
    cards: [
      { q: 'What does the formula H₂O tell you?', a: 'Each molecule has 2 hydrogen atoms and 1 oxygen atom.' },
      { q: 'O₂ is a molecule but not a compound. Why?', a: 'Both of its atoms are oxygen, so it contains only one element.' },
      { q: 'How many atoms are in one molecule of glycerin, C₃H₈O₃?', a: '14: 3 carbon, 8 hydrogen and 3 oxygen.' },
      { q: 'What is a compound?', a: 'A substance made of two or more different elements chemically joined.' },
    ],
  },
  {
    id: 'solutions',
    symbol: 'So',
    read: [{ ch: 3, from: 42, to: 44 }, { ch: 9, from: 137, to: 139 }],
    title: 'Mixtures and solutions',
    tagline: 'Mixed, but not joined',
    plain: [
      'A mixture is two or more substances mixed together but not chemically joined. You can often separate them again.',
      'A solution is a mixture where one substance dissolves completely into another, so it looks like one clear liquid. The thing that dissolves is the solute. The liquid it dissolves in is the solvent.',
    ],
    beauty: [
      'A clear toner is a solution: ingredients like glycerin and niacinamide are dissolved in water, the solvent.',
      'A two-phase makeup remover, the kind you shake before use, is a mixture that is not a solution. Leave it still and it separates back into two layers.',
    ],
    points: [
      'Water is the most common solvent, in chemistry and in skincare.',
      'Concentration means how much solute is in a certain amount of solution. "10% niacinamide" means about 10 g in every 100 g of serum (cosmetic labels usually measure by weight).',
      'In a mixture, each part keeps its own properties. In a compound, the elements are chemically joined and the properties change.',
    ],
    terms: [
      ['Mixture', 'Two or more substances mixed but not chemically joined.'],
      ['Solution', 'A mixture where one substance dissolves completely into another.'],
      ['Solute', 'The substance that gets dissolved.'],
      ['Solvent', 'The substance that does the dissolving, often water.'],
      ['Concentration', 'How much solute is in a certain amount of solution.'],
    ],
    cards: [
      { q: 'In a toner, glycerin is dissolved in water. Which is the solute and which is the solvent?', a: 'Glycerin is the solute; water is the solvent.' },
      { q: 'What does "10% niacinamide" on a serum mean?', a: 'About 10 g of niacinamide in every 100 g of serum.' },
      { q: 'What is the difference between a mixture and a compound?', a: 'In a mixture the substances are only mixed and can be separated; in a compound the elements are chemically joined.' },
      { q: 'A two-phase makeup remover separates into layers. Is it a solution?', a: 'No. It is a mixture, because the liquids don\'t dissolve into each other.' },
    ],
  },
  {
    id: 'polarity',
    symbol: 'Po',
    read: [{ ch: 14, from: 227, to: 233 }, { ch: 9, from: 138, to: 138 }],
    title: 'Polar and non-polar',
    tagline: 'Why oil and water don\'t mix',
    plain: [
      'Some molecules have a slightly positive end and a slightly negative end, a bit like a weak magnet. These molecules are polar. In other molecules the charge is spread evenly, so they are non-polar.',
      'Polar substances mix well with other polar substances, and non-polar with non-polar. Chemists say "like dissolves like".',
    ],
    beauty: [
      'Water is polar, and oils are non-polar. That is why water alone can\'t rinse off waterproof mascara.',
      'A cleansing oil works the other way round: the oil (non-polar) dissolves the oily makeup (also non-polar).',
    ],
    points: [
      'Water is very polar. Oils, waxes and most silicones are non-polar.',
      'Water-loving (hydrophilic) substances are usually polar. Oil-loving (lipophilic) substances are usually non-polar.',
      'Salt and sugar dissolve in water because they are attracted to its charged ends.',
    ],
    terms: [
      ['Polar', 'Having a slightly positive end and a slightly negative end.'],
      ['Non-polar', 'Having the charge spread evenly, with no positive or negative end.'],
      ['Hydrophilic', 'Water-loving: mixes with or dissolves in water.'],
      ['Lipophilic', 'Oil-loving: mixes with or dissolves in oil. Hydrophobic means water-fearing.'],
      ['Like dissolves like', 'Polar substances dissolve in polar ones, and non-polar in non-polar.'],
    ],
    cards: [
      { q: 'Why can\'t water alone remove waterproof mascara?', a: 'Water is polar and the mascara is oily (non-polar), and like dissolves like.' },
      { q: 'What does "polar" mean?', a: 'The molecule has a slightly positive end and a slightly negative end.' },
      { q: 'What does "hydrophilic" mean?', a: 'Water-loving: it mixes with or dissolves in water.' },
      { q: 'Why does a cleansing oil remove makeup?', a: 'Oil is non-polar, so it dissolves oily, non-polar makeup.' },
    ],
  },
  {
    id: 'emulsions',
    symbol: 'Em',
    read: [{ ch: 9, from: 153, to: 154 }, { ch: 17, from: 259, to: 259 }],
    title: 'Emulsions and surfactants',
    tagline: 'How creams and cleansers mix oil and water',
    plain: [
      'Shake oil and water together and they soon separate again. An emulsion is tiny droplets of one liquid spread all through another.',
      'An emulsifier stops the droplets from joining up and separating. Many emulsifiers are surfactants: molecules with a water-loving head and an oil-loving tail.',
    ],
    beauty: [
      'Most face creams and lotions are emulsions. In an oil-in-water (O/W) cream, oil droplets sit in water, and it usually feels light. In a water-in-oil (W/O) cream, water droplets sit in oil, and it usually feels richer.',
      'Shampoo and micellar water use surfactants. Their oil-loving tails grab oil and dirt, and their water-loving heads let water carry it away. Clumps of surfactants with their tails tucked inside are called micelles.',
    ],
    points: [
      'An emulsion needs an emulsifier, or it separates over time.',
      'A surfactant has two ends: a hydrophilic (water-loving) head and a lipophilic (oil-loving) tail.',
      'O/W means oil droplets in water. W/O means water droplets in oil.',
    ],
    terms: [
      ['Emulsion', 'Tiny droplets of one liquid spread through another liquid it doesn\'t mix with.'],
      ['Emulsifier', 'An ingredient that keeps an emulsion from separating.'],
      ['Surfactant', 'A molecule with a water-loving head and an oil-loving tail.'],
      ['Micelle', 'A tiny ball of surfactant molecules, tails inside, that can hold oil.'],
    ],
    cards: [
      { q: 'What is an emulsion?', a: 'Tiny droplets of one liquid spread through another liquid it doesn\'t mix with, like oil in water.' },
      { q: 'What are the two ends of a surfactant molecule?', a: 'A water-loving (hydrophilic) head and an oil-loving (lipophilic) tail.' },
      { q: 'What does O/W mean on a cream?', a: 'Oil-in-water: oil droplets spread through water.' },
      { q: 'What is a micelle?', a: 'A tiny ball of surfactant molecules with their oil-loving tails inside, which can hold oil and dirt.' },
    ],
  },
  {
    id: 'ph',
    symbol: 'pH',
    read: [{ ch: 11, from: 170, to: 173 }, { ch: 11, from: 182, to: 185 }],
    title: 'Acids, bases and pH',
    tagline: 'The 0 to 14 scale on your skincare',
    plain: [
      'The pH scale shows how acidic or basic a water-based liquid is, from 0 to 14. Below 7 is acidic, 7 is neutral (like pure water), and above 7 is basic. Basic is also called alkaline.',
      'Each step on the scale is ten times stronger than the one before. A liquid at pH 3 is ten times more acidic than one at pH 4.',
    ],
    beauty: [
      'The surface of your skin is slightly acidic, usually around pH 4.5 to 5.5. This thin acidic layer is called the acid mantle, and many cleansers are made to stay close to it.',
      'Traditional bar soap is basic, often around pH 9 to 10. That is one reason it can leave skin feeling tight and dry. Exfoliating acids like glycolic acid (an AHA) and salicylic acid (a BHA) work in acidic products.',
    ],
    points: [
      'Acids release hydrogen ions (H⁺) in water. Bases take them up, or release hydroxide ions (OH⁻).',
      'When an acid and a base react, they cancel each other out. This is called neutralisation, and it makes a salt and water.',
      'pH only applies to products that contain water. A pure oil has no pH.',
    ],
    terms: [
      ['pH', 'A scale from 0 to 14 showing how acidic or basic a water-based liquid is.'],
      ['Acid', 'A substance that releases hydrogen ions (H⁺) in water. pH below 7.'],
      ['Base (alkali)', 'A substance that takes up hydrogen ions or releases hydroxide ions (OH⁻). pH above 7.'],
      ['Neutral', 'Neither acidic nor basic: pH 7.'],
      ['Neutralisation', 'An acid and a base reacting to make a salt and water.'],
      ['Ion', 'An atom or group of atoms with an electric charge, because it has gained or lost electrons.'],
    ],
    cards: [
      { q: 'Is pH 3 acidic, neutral or basic?', a: 'Acidic: anything below 7 is acidic.' },
      { q: 'How much more acidic is pH 4 than pH 5?', a: 'Ten times: each step on the pH scale is a factor of ten.' },
      { q: 'What is the usual pH range of the skin\'s surface?', a: 'Slightly acidic, around pH 4.5 to 5.5.' },
      { q: 'Why can traditional bar soap feel drying?', a: 'It is basic, often around pH 9 to 10, while skin is slightly acidic.' },
      { q: 'What do an acid and a base make when they neutralise each other?', a: 'A salt and water.' },
    ],
  },
  {
    id: 'reactions',
    symbol: 'Rx',
    read: [{ ch: 7, from: 109, to: 124 }],
    title: 'Chemical reactions',
    tagline: 'Making new substances',
    plain: [
      'In a chemical reaction, atoms rearrange to make new substances. No atoms are created or lost: they are only regrouped.',
      'The substances you start with are the reactants, and the new ones are the products. Chemists write it as reactants → products. Signs of a reaction include a new colour, bubbles of gas, heat, or a new smell.',
    ],
    beauty: [
      'Soap is made by a reaction called saponification: fats or oils + a strong base (sodium hydroxide, called lye) → soap + glycerin.',
      'Hair bleach and permanent hair dye use hydrogen peroxide, which reacts with (oxidises) the colour molecules in hair. That is a chemical change. Dissolving sugar in water is only a physical change, because no new substance is made.',
    ],
    points: [
      'The mass of the products equals the mass of the reactants, because no atoms are lost (conservation of mass).',
      'A physical change (melting, dissolving) makes no new substance. A chemical change does.',
      'Safety: never mix cleaning products such as bleach and ammonia. Their reaction makes toxic gases.',
    ],
    terms: [
      ['Chemical reaction', 'A process where atoms rearrange to make new substances.'],
      ['Reactants', 'The substances you start with in a reaction.'],
      ['Products', 'The new substances a reaction makes.'],
      ['Saponification', 'The reaction of fats or oils with a strong base that makes soap and glycerin.'],
      ['Oxidation', 'A reaction where a substance loses electrons, often by reacting with oxygen or something like hydrogen peroxide.'],
      ['Physical change', 'A change in form, like melting or dissolving, that makes no new substance.'],
    ],
    cards: [
      { q: 'What are the reactants and products of saponification?', a: 'Fats or oils + a strong base (lye) → soap + glycerin.' },
      { q: 'Is dissolving sugar in water a chemical or a physical change?', a: 'Physical: no new substance is made.' },
      { q: 'What does hydrogen peroxide do in hair bleach?', a: 'It oxidises (reacts with) the colour molecules in hair.' },
      { q: 'Give two signs that a chemical reaction has happened.', a: 'Any two of: a new colour, gas bubbles, heat, a new smell.' },
      { q: 'Why does the mass stay the same in a reaction?', a: 'No atoms are created or lost; they are only rearranged.' },
    ],
  },
];
