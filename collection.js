// Сведения с открытых страниц ODC. Статичная подборка для демонстрации.
const inventory = [
  {
    id:'rocky', name:'Rocky', kind:'Футболка', category:'tees', line:'Cinema Club', color:'Чёрный',
    sizes:['S','M','L','XL','XXL'], price:6900,
    detail:'Мы взяли кадр из «Рокки» для спины, а на груди напечатали маленькие боксёрские перчатки. Сшили футболку из мягкого хлопка с эластаном и оставили свободную посадку.',
    fabric:'98% хлопок, 2% эластан. Плотность 240 г/м². Шелкография.',
    view:['Со спины','Спереди'], link:'tshirts/tproduct/1158018121-470784420833-rocky-t-shirt'
  },
  {
    id:'taxi', name:'Taxi Driver', kind:'Футболка', category:'tees', line:'Cinema Club', color:'Экрю',
    sizes:['M','L','XL','XXL'], price:6900,
    detail:'Мы напечатали жёлтый постер «Таксиста» на плотном хлопке цвета экрю. Под воротом на спине спрятали зеркало такси. Посадку сделали свободной.',
    fabric:'100% хлопок. Плотность 300 г/м². Шелкография.',
    view:['Спереди','Со спины'], link:'tshirts/tproduct/1158018121-988792786693-taxi-driver-t-shirt'
  },
  {
    id:'bullet', name:'Bullet', kind:'Футболка', category:'tees', line:'Cinema Club', color:'Серый',
    sizes:['S','M','L','XL','XXL'], price:6900,
    detail:'Мы поместили цветной кадр в центр футболки и перенесли его на мягкий трикотаж шелкографией. Крой оставили свободным.',
    fabric:'98% хлопок, 2% эластан. Плотность 240 г/м².',
    view:['Спереди','Принт'], link:'tshirts/tproduct/1158018121-522005139543-bullet-t-shirt'
  },
  {
    id:'loud', name:'Loud Cult', kind:'Худи', category:'sweats', line:'Loud Cult', color:'Чёрный',
    sizes:['XXL'], price:11300,
    detail:'Всю спину мы отдали под графику. Спереди добавили объёмный карман и маленькую нашивку. Капюшон можно затянуть по себе.',
    fabric:'100% хлопок. Плотность 430 г/м². Шелкография.',
    view:['Со спины','Спереди'], link:'hoodie/tproduct/1158064571-942418826383-loud-cult-hoodie'
  },
  {
    id:'resist',name:'Resistance 01',kind:'Свитшот',category:'sweats',line:'Resistance',color:'Серый',
    sizes:['XXL','XXXL'],price:9800,
    detail:'Мы окрасили свитшот пигментом, чтобы подчеркнуть швы. Для рисунка выбрали розовую краску. Посадку сделали свободной.',
    fabric:'100% хлопок. Плотность 450 г/м². Шелкография.',
    view:['Спереди','Деталь'],link:'tproduct/1705453391-394335256133-resistance-swt-1'
  },
  {
    id:'liner',name:'Reversible PG',kind:'Куртка',category:'outer',line:'ODC',color:'Серый',
    sizes:['One size'],price:21700,
    detail:'Мы простегали одну сторону лайнера и сделали карманы с обеих сторон. После пигментного окрашивания оттенок каждой куртки получается немного другим.',
    fabric:'Ткань из полиамида, утеплитель из синтепона. Пигментное окрашивание.',
    view:['Первая сторона','Вторая сторона'],link:'jackets/tproduct/1158075751-433366341152-reversible-pg-jkt'
  },
  {
    id:'blank',name:'Blank Zip',kind:'Худи',category:'sweats',line:'Blank',color:'Чёрный',
    sizes:['M','L','XL'],price:10800,
    detail:'Мы выбрали плотный мягкий хлопок, вшили молнию YKK и сделали глубокий капюшон. Спереди добавили два накладных кармана.',
    fabric:'100% хлопок. Плотность 380 г/м².',
    view:['Спереди','Манжета'],link:'hoodie/tproduct/1158064571-724029077852-blank-hoodie-zip'
  },
  {
    id:'vest',name:'Loud Cult Light',kind:'Жилет',category:'outer',line:'Loud Cult',color:'Тёмный',
    sizes:['One size'],price:6600,
    detail:'В серии Loud Cult мы попробовали сшить лёгкий двусторонний жилет. Добавили два объёмных кармана, чтобы всё нужное помещалось под рукой.',
    fabric:'Ткань рипстоп с армирующей нитью.',
    view:['Спереди','Со спины'],link:'jackets/tproduct/1158075751-173226709393-loud-cult-light-vest'
  }
];
