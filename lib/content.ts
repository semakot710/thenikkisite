export type Language = 'ru' | 'en';
export type WorkCategory = 'back' | 'sleeve' | 'chest' | 'legs' | 'detail';
export type Work = { id: string; src: string; titleRu: string; titleEn: string; category: WorkCategory; additionalCategories?: WorkCategory[]; visible: boolean; position?: string };
export type Content = { brand: string; cityRu: string; cityEn: string; headlineRu: string; headlineEn: string; aboutRu: string; aboutEn: string; telegram: string; whatsapp: string; instagram: string; tone: 'mono' | 'muted' | 'original'; works: Work[]; revision: number; };
export const initialContent: Content = {
  brand: 'THE NIKKI', cityRu: 'Санкт-Петербург', cityEn: 'Saint Petersburg',
  headlineRu: 'Искусство, которое остается с тобой.', headlineEn: 'Art that stays with you.',
  aboutRu: "THE NIKKI — закрытое пространство для индивидуальной работы. Здесь встречаются только по записи. Ключ — знак доверия: за этой дверью всё внимание посвящено тебе и твоему проекту.\n\nЯ работаю с линией, контрастом и формой тела, превращая личную идею в цельную композицию. О себе предпочитаю говорить через татуировки — остальное открывается при встрече. От первого разговора до последнего штриха создаём историю, которую ты унесёшь с собой на всю жизнь.",
  aboutEn: "THE NIKKI is a private space for individual work. Visits are by appointment only. The key is a sign of trust: behind this door, all attention is devoted to you and your project.\n\nI work with line, contrast and the shape of the body to turn a personal idea into a complete composition. I prefer to let my tattoos speak for me — the rest unfolds when we meet. From our first conversation to the final stroke, we create a story you will carry for a lifetime.",
  telegram: 'https://t.me/thenikkitattoo', whatsapp: 'https://wa.me/79522240439', instagram: 'https://www.instagram.com/thenikkitattoo/',
  tone: 'mono', works: [
    {id:'tiger',src:'/works/work-03.jpg',titleRu:'Тигр. Композиция на спине',titleEn:'Tiger. Back composition',category:'back',visible:true,position:'50% 52%'},
    {id:'skull',src:'/works/work-07.jpg',titleRu:'Иисус. Рукав в стиле «чикано» в современном исполнении',titleEn:'Jesus. A contemporary Chicano sleeve',category:'sleeve',visible:true,position:'55% 48%'},
    {id:'gothic',src:'/works/work-01.jpg',titleRu:'Православие. Композиция на спине',titleEn:'Orthodoxy. Back composition',category:'back',visible:true,position:'50% 48%'},
    {id:'mask',src:'/works/work-04.jpg',titleRu:'Маска Махакала. Композиция на спине',titleEn:'Mahakala mask. Back composition',category:'back',visible:true,position:'50% 50%'},
    {id:'dragon',src:'/works/work-02.jpg',titleRu:'Дракон. Рукав в японском стиле',titleEn:'Dragon. Japanese-style sleeve',category:'sleeve',visible:true,position:'45% 45%'},
    {id:'collage',src:'/works/work-05.jpg',titleRu:'Череп с деньгами. Рукав в стиле «чикано» в современном исполнении',titleEn:'Skull and money. A contemporary Chicano sleeve',category:'sleeve',visible:true,position:'50% 50%'},
    {id:'detail',src:'/works/work-06.jpg',titleRu:'Гладиатор. Детали и символы',titleEn:'Gladiator. Details & symbols',category:'detail',visible:true,position:'50% 50%'},
    {id:"marine-leg",src:"/works/marine-leg.jpg",titleRu:"Морская тематика. Проект ноги вкруг",titleEn:"Marine theme. Full leg project.",category:"legs",visible:true,position:"50% 65%"},
    {id:"mixed-legs",src:"/works/mixed-legs.jpg",titleRu:"Микс стилей. Обе ноги вкруг",titleEn:"Mix of styles. Both legs, all around",category:"legs",visible:true,position:"50% 82%"},
    {id:'orthodox-chest',src:'/works/orthodox-chest.jpg',titleRu:'Проект на груди в православном стиле',titleEn:'Orthodox-style chest project',category:'chest',visible:true,position:'50% 35%'},
    {id:'archangel-sleeve',src:'/works/archangel-sleeve.jpg',titleRu:'Архангел Михаил. Рукав в православном стиле',titleEn:'Archangel Michael. Orthodox-style sleeve',category:'sleeve',visible:true,position:'50% 50%'},
    {id:'hand-lettering',src:'/works/hand-lettering.jpg',titleRu:'Миниатюра. Надписи на кисти',titleEn:'Miniature. Hand lettering',category:'detail',visible:true,position:'50% 65%'},
    {id:'buddhist-back',src:'/works/buddhist-back.jpg',titleRu:'Проект на спине с буддистскими знаками',titleEn:'Back project with Buddhist symbols',category:'back',additionalCategories:['detail'],visible:true,position:'50% 85%'},
    {id:'japanese-sleeve',src:'/works/japanese-sleeve.jpg',titleRu:'Япония. Рукав в традиционном азиатском стиле',titleEn:'Japan. Traditional Asian-style sleeve',category:'sleeve',visible:true,position:'50% 65%'},
    {id:'letter-sword-detail',src:'/works/letter-sword-detail.jpg',titleRu:'Миниатюра. Буква с мечом',titleEn:'Miniature. Letter with a sword',category:'detail',visible:true,position:'50% 50%'},
    {id:'sun-moon-back',src:'/works/sun-moon-back.jpg',titleRu:'Солнце и луна. Композиция на спине — в процессе',titleEn:'Sun and moon. Back composition — in progress',category:'back',visible:true,position:'50% 85%'},
    {id:'asian-dragon-back',src:'/works/asian-dragon-back.png',titleRu:'Дракон. Композиция в азиатском стиле',titleEn:'Dragon. Asian-style composition',category:'back',visible:true,position:'50% 85%'},
    {id:'eternal-sleeve',src:'/works/eternal-sleeve.jpg',titleRu:'Eternal. Классика с использованием геометрии',titleEn:'Eternal. Classic imagery with geometry',category:'sleeve',visible:true,position:'50% 65%'},
    {id:'angel-doves-detail',src:'/works/angel-doves-detail.jpg',titleRu:'Ангел и голуби. Фрагмент работы на внутренней стороне предплечья',titleEn:'Angel and doves. Inner forearm detail',category:'detail',visible:true,position:'50% 55%'},
    {id:'leopard-back',src:'/works/leopard-back.jpg',titleRu:'Леопард. Композиция на спине с орнаментальными деталями',titleEn:'Leopard. Back composition with ornamental details',category:'back',visible:true,position:'50% 60%'},
    {id:'god-prayer-back',src:'/works/god-prayer-back.jpg',titleRu:'Бог. Проект на спине с молитвой',titleEn:'God. Back project with a prayer',category:'back',visible:true,position:'50% 100%'},
    {id:'medusa-skull-chest',src:'/works/medusa-skull-chest.jpg',titleRu:'Медуза и череп. Композиция на груди в современном исполнении',titleEn:'Medusa and skull. A contemporary chest composition',category:'chest',visible:true,position:'50% 0%'},
    {id:'dragon-chest-back',src:'/works/dragon-chest-back.jpg',titleRu:'Дракон. Проект на груди, переходящий на спину',titleEn:'Dragon. Chest project extending onto the back',category:'chest',visible:true,position:'50% 65%'},
    {id:'koi-leg-detail',src:'/works/koi-leg-white.png',titleRu:'Кои. Фрагмент ноги в смешанном стиле',titleEn:'Koi. Mixed-style leg detail',category:'legs',visible:true,position:'50% 80%'},
  ], revision: 0,
};
