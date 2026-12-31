// Every word the game shows, in English and Georgian.
(function (root) {
  'use strict';
  const WORDS = {
    en: {
      langName: 'English',
      // first screen
      solo: 'Play the computer', pass: 'Pass one phone', online: 'Play online', resume: 'Continue your game',
      resumeAt: 'Round {n}. You have {a}, the leader has {b}.', resumeTop: 'Round {n}. You lead with {a}.', resumeEven: 'Round {n}. Level on {a}.', resumePass: 'Round {n}, {name} is next.', share: 'Share', invite: 'Invite friends',
      settings: 'Settings', skin: 'Card style', skin_original: 'Original', skin_woven: 'Woven', skin_enamel: 'Enamel', skin_illustrated: 'Illustration',
      how: 'How to play', sound: 'Sound', music: 'Music', speed: 'Fast moves', language: 'Language', on: 'On', off: 'Off',
      // setting up
      soloTitle: 'Play the computer', rivals: 'Opponents', strength: 'Strength', easy: 'Easy', normal: 'Normal', hard: 'Hard',
      goal: 'Points to win', goal10: '10, short', goal15: '15', goal20: '20, long', start: 'Start', you: 'You', changeFace: 'Change picture',
      record: 'Won {w} of {n} on this strength.', recordBest: 'Won {w} of {n} on this strength. Quickest win: {r} rounds.',
      replaces: 'This replaces the game you have saved.',
      passTitle: 'Pass one phone', players: 'Players', player: 'Player {n}', add: 'Add a player', remove: 'Remove', name: 'Name',
      // playing
      yourTurn: 'Your turn', turnOf: '{name}, your turn', hintFirst: 'Tap three different yarns, then Take.', hintCan: 'A glowing carpet is yours to weave. Tap it.',
      hint: 'Take yarn, or tap a carpet.', hintNone: 'No yarn left. Tap a carpet.', hintPass: 'Nothing can be done this turn.',
      more1: 'Pick 1 more', more2: 'Pick 2 more', orPair: 'Pick 2 more, or the same again', take: 'Take', clear: 'Clear', skip: 'Skip turn',
      thinks: '{name} is thinking', starts: '{name} starts', lastRound: 'Last round', round: 'Round {n}', points: 'points', of: 'of {n}',
      took: '{name} takes', gaveBack: 'gives back', wove: '{name} weaves', kept: '{name} reserves', keptUnseen: '{name} reserves an unseen carpet', skipped: '{name} skips',
      tookYou: 'You take', woveYou: 'You weave', keptYou: 'You reserve', keptUnseenYou: 'You reserve an unseen carpet', skippedYou: 'You skip',
      visits: '{patron} visits {name}', visitsYou: '{patron} visits you',
      menu: 'Menu', back: 'Back to the game', leave: 'Leave, and keep the game for later', close: 'Close',
      // a carpet
      gives: 'Takes 1 off the price of every later carpet that needs this colour.', worth: '{n} points', worth1: '1 point', worth0: 'No points',
      price: 'Price', have: 'your carpets', pay: 'you pay', free: 'free', weave: 'Weave it', weaveFree: 'Weave it for free',
      need: 'You still need', reserve: 'Reserve, take 1 silk', reserveNoSilk: 'Reserve (no silk left)', shelfFull: 'Your shelf is full: 3 of 3 reserved.',
      swap: 'Tap a yarn to pay with silk instead.', notNow: 'You can do this on your turn.', reservedBy: 'Reserved by {name}',
      unseen: 'Unseen carpet, level {l}', unseenText: 'Take the top carpet of this pile without showing it. Only you will know what it is. {n} left.', unseenHidden: 'Hidden until {name} weaves it.',
      level: 'Level {l}', lacking: 'missing',
      // yarn limit
      tooMuch: 'You hold {n} yarns', tooMuchText: 'You may keep 10. Tap {k} to give back.', tooMuchText1: 'You may keep 10. Tap one to give back.', giveBack: 'Give back', cancel: 'Cancel',
      // patrons
      patronText: 'Visits the first weaver to finish these carpets.', patronDone: 'All the carpets are ready.', choosePatron: 'Two patrons want to visit', choosePatronText: 'Only one can come this turn. The other may come next time.', welcome: 'Welcome',
      // someone's things
      carpetsWoven: 'Carpets woven', yarnHeld: 'Yarn', reserved: 'Reserved', nothing: 'None yet', patrons: 'Patrons',
      // handing over
      handTo: 'Pass the phone to {name}', handText: 'Reserved carpets are secret, so let {name} hold the phone.', ready: 'I am {name}',
      // the end
      youWin: 'You win!', wins: '{name} wins', shared: 'A shared win', endIn: '{n} rounds', again: 'Play again', home: 'Home', yourWall: 'Your carpets', wallOf: '{name}: carpets', carpetsN: '{n} carpets', carpets1: '1 carpet',
      tieBreak: 'Level on points, so the weaver with fewer carpets wins.',
      // online
      onlineTitle: 'Play online', yourName: 'Your name', openTables: 'Open tables', noTables: 'No open tables. Start one and your friends will see it here.', newTable: 'Start a table', join: 'Join', yourGames: 'Your games', open: 'Open',
      waiting: 'Waiting for players', waitingHost: 'Waiting for {name} to start', startNow: 'Start with {n} players', startNeed: 'One more player needed', leaveTable: 'Leave the table', yourMove: 'Your move', moveOf: '{name} to move', connecting: 'Connecting',
      onlineNone: 'Online play works when you are signed in to claude.ai.', onlineRead: 'You can watch, but not play. Ask the owner of this page to invite you as an editor.',
      onlineLost: 'Cannot reach the table right now. The game will catch up by itself.', onlineFull: 'This table is full.', onlineOld: 'This table was started with another version of the game.', saveFailed: 'Your move was not sent. Try again.', shareHint: 'Friends must be invited to this page as editors to play.',
      noLine: 'No connection. Trying again…', hostAway: 'The host has stepped away', away: 'Stepped away', isAway: '{name} has stepped away', letBot: 'Let the computer play', satIn: 'The computer played for you while you were away. You are back from your next turn.',
      tableGone: 'This table is no longer open.', withoutYou: 'That game started without you.', invitedBy: '{name} invites you to play', inviteText: '{name} invites you to a game of Pardagi:', copied: 'Link copied. Send it to your friends.', tellText: 'Pardagi, a carpet weaving game for your phone:',
      addBot: 'Add a computer player', listed: 'Your table is also in the list that everyone sees.', resumeOnline: 'Back to your online game',
      installApk: 'Download the Pardagi app and open the file. Android will ask you to allow installing it. You only do this once: the game updates itself.', getApp: 'Download the app', openApp: 'Open in the app', updated: 'The game was updated.',
      install: 'Put it on your phone', installIos: 'In Safari, tap Share, then Add to Home Screen. Pardagi will open like an app.', installHow: 'Open your browser menu and choose Install or Add to Home Screen. Pardagi will open like an app.',
      // how to play
      h1: 'The goal', h1t: 'Weave carpets that earn points. When someone reaches 15, or the total you chose, everyone finishes the round and the most points win. If two are level, the one with fewer carpets wins.',
      h2: 'On your turn, do one thing', h2a: 'Take 3 yarns of different colours.', h2b: 'Take 2 of the same colour, if its pile has 4 or more.', h2c: 'Weave a carpet by paying its price.', h2d: 'Reserve a carpet for later and take 1 silk. You can hold 3.',
      h3: 'Reading a carpet', h3a: 'Points it is worth', h3b: 'The colour it gives you', h3c: 'Its price in yarn',
      h4: 'Carpets pay you back', h4t: 'Every carpet you weave takes 1 off the price of its colour, for the rest of the game. The tassels already show the price for you, so they shrink as you go.',
      h5: 'Silk and the limit', h5t: 'Silk stands in for any colour. You can end a turn with 10 yarns at most.',
      h6: 'Patrons', h6t: 'Each patron wants to see certain carpets. Weave them all and the patron comes to you, bringing 3 points. Only one can visit each turn.',
      got: 'Got it',
    },
    ka: {
      langName: 'ქართული',
      solo: 'კომპიუტერთან თამაში', pass: 'ერთი ტელეფონით', online: 'ონლაინ თამაში', resume: 'თამაშის გაგრძელება',
      resumeAt: 'რაუნდი {n}. შენ გაქვს {a}, ლიდერს {b}.', resumeTop: 'რაუნდი {n}. ლიდერობ {a} ქულით.', resumeEven: 'რაუნდი {n}. ანგარიში თანაბარია: {a}.', resumePass: 'რაუნდი {n}. შემდეგი სვლა: {name}.', share: 'გაზიარება', invite: 'მეგობრების მოწვევა',
      settings: 'პარამეტრები', skin: 'ბარათების სტილი', skin_original: 'ძველი', skin_woven: 'ნაქსოვი', skin_enamel: 'მინანქარი', skin_illustrated: 'ილუსტრაცია',
      how: 'თამაშის წესები', sound: 'ხმა', music: 'მუსიკა', speed: 'სწრაფი სვლები', language: 'ენა', on: 'ჩართულია', off: 'გამორთულია',
      soloTitle: 'კომპიუტერთან თამაში', rivals: 'მეტოქეები', strength: 'სირთულე', easy: 'მარტივი', normal: 'საშუალო', hard: 'რთული',
      goal: 'რამდენ ქულამდე', goal10: '10, მოკლე', goal15: '15', goal20: '20, გრძელი', start: 'დაწყება', you: 'შენ', changeFace: 'სურათის შეცვლა',
      record: 'ამ სირთულეზე მოგებულია {n}‑დან {w}.', recordBest: 'ამ სირთულეზე მოგებულია {n}‑დან {w}. უსწრაფესი მოგება: {r} რაუნდი.',
      replaces: 'შენახული თამაში წაიშლება.',
      passTitle: 'ერთი ტელეფონით', players: 'მოთამაშეები', player: 'მოთამაშე {n}', add: 'მოთამაშის დამატება', remove: 'წაშლა', name: 'სახელი',
      yourTurn: 'შენი სვლაა', turnOf: '{name}, შენი სვლაა', hintFirst: 'შეეხე სამ სხვადასხვა ძაფს და დააჭირე „აიღე“.', hintCan: 'მანათობელი ფარდაგის მოქსოვა უკვე შეგიძლია. შეეხე.',
      hint: 'აიღე ძაფი ან შეეხე ფარდაგს.', hintNone: 'ძაფი აღარ არის. შეეხე ფარდაგს.', hintPass: 'ამ სვლაზე ვერაფერს იზამ.',
      more1: 'აირჩიე კიდევ 1', more2: 'აირჩიე კიდევ 2', orPair: 'აირჩიე კიდევ 2, ან იგივე კიდევ ერთხელ', take: 'აიღე', clear: 'გაუქმება', skip: 'სვლის გამოტოვება',
      thinks: '{name} ფიქრობს', starts: 'იწყებს {name}', lastRound: 'ბოლო რაუნდი', round: 'რაუნდი {n}', points: 'ქულა', of: '{n}‑დან',
      took: '{name} იღებს', gaveBack: 'აბრუნებს', wove: '{name} ქსოვს', kept: '{name} ინახავს', keptUnseen: '{name} ინახავს უცნობ ფარდაგს', skipped: '{name} გამოტოვებს სვლას',
      tookYou: 'შენ იღებ', woveYou: 'შენ ქსოვ', keptYou: 'შენ ინახავ', keptUnseenYou: 'შენ ინახავ უცნობ ფარდაგს', skippedYou: 'შენ გამოტოვებ სვლას',
      visits: '{name}: სტუმრად მოვიდა {patron}', visitsYou: 'შენთან მოვიდა {patron}',
      menu: 'მენიუ', back: 'თამაშში დაბრუნება', leave: 'გასვლა, თამაში შეინახება', close: 'დახურვა',
      gives: 'ამ ფერის ძაფი ყოველ შემდეგ ფარდაგზე 1‑ით ნაკლები დაგჭირდება.', worth: '{n} ქულა', worth1: '1 ქულა', worth0: 'ქულის გარეშე',
      price: 'ფასი', have: 'შენი ფარდაგები', pay: 'იხდი', free: 'უფასოდ', weave: 'მოქსოვე', weaveFree: 'მოქსოვე უფასოდ',
      need: 'გაკლია', reserve: 'შეინახე და აიღე 1 აბრეშუმი', reserveNoSilk: 'შეინახე (აბრეშუმი აღარ არის)', shelfFull: 'თარო სავსეა: შენახულია 3 ფარდაგი.',
      swap: 'შეეხე ძაფს, თუ მის ნაცვლად აბრეშუმით გინდა გადახდა.', notNow: 'ამას შენს სვლაზე შეძლებ.', reservedBy: 'შეინახა: {name}',
      unseen: 'უცნობი ფარდაგი, დონე {l}', unseenText: 'აიღე ამ დასტის ზედა ფარდაგი ისე, რომ არავის აჩვენო. მხოლოდ შენ გეცოდინება, რა არის. დარჩენილია {n}.', unseenHidden: 'დამალულია, სანამ {name} მოქსოვს.',
      level: 'დონე {l}', lacking: 'აკლია',
      tooMuch: 'გაქვს {n} ძაფი', tooMuchText: 'შეგიძლია დაიტოვო 10. აირჩიე {k} დასაბრუნებლად.', tooMuchText1: 'შეგიძლია დაიტოვო 10. აირჩიე ერთი დასაბრუნებლად.', giveBack: 'დააბრუნე', cancel: 'გაუქმება',
      patronText: 'თავად ეწვევა იმას, ვინც ამ ფარდაგებს პირველი მოქსოვს.', patronDone: 'ყველა ფარდაგი მზადაა.', choosePatron: 'ორ დამკვეთს უნდა შენთან სტუმრობა', choosePatronText: 'ამ სვლაზე მხოლოდ ერთი მოვა. მეორე შეიძლება შემდეგ ჯერზე გეწვიოს.', welcome: 'მობრძანდი',
      carpetsWoven: 'მოქსოვილი ფარდაგები', yarnHeld: 'ძაფი', reserved: 'შენახული', nothing: 'ჯერ არაფერი', patrons: 'დამკვეთები',
      handTo: 'გადაეცი ტელეფონი: {name}', handText: 'შენახული ფარდაგები საიდუმლოა. ტელეფონი შემდეგ მოთამაშეს გადაეცი.', ready: 'მე ვარ {name}',
      youWin: 'შენ გაიმარჯვე!', wins: 'გაიმარჯვა: {name}', shared: 'გამარჯვება გაიყო', endIn: '{n} რაუნდი', again: 'კიდევ ერთხელ', home: 'მთავარი', yourWall: 'შენი ფარდაგები', wallOf: 'ფარდაგები: {name}', carpetsN: '{n} ფარდაგი', carpets1: '1 ფარდაგი',
      tieBreak: 'ქულები თანაბარია, ამიტომ იგებს ის, ვისაც ნაკლები ფარდაგი აქვს.',
      onlineTitle: 'ონლაინ თამაში', yourName: 'შენი სახელი', openTables: 'ღია მაგიდები', noTables: 'ღია მაგიდა არ არის. გახსენი და მეგობრები აქ დაინახავენ.', newTable: 'მაგიდის გახსნა', join: 'შესვლა', yourGames: 'შენი თამაშები', open: 'გახსნა',
      waiting: 'ველოდებით მოთამაშეებს', waitingHost: 'თამაშს დაიწყებს {name}', startNow: 'დაწყება: {n} მოთამაშე', startNeed: 'საჭიროა კიდევ ერთი მოთამაშე', leaveTable: 'მაგიდიდან გასვლა', yourMove: 'შენი სვლაა', moveOf: 'სვლა: {name}', connecting: 'კავშირი მყარდება',
      onlineNone: 'ონლაინ თამაში მუშაობს, როცა claude.ai-ზე შესული ხარ.', onlineRead: 'შეგიძლია უყურო, მაგრამ ვერ ითამაშებ. სთხოვე გვერდის მფლობელს, რედაქტორად დაგამატოს.',
      onlineLost: 'მაგიდასთან კავშირი დროებით არ არის. თამაში თავად განახლდება.', onlineFull: 'მაგიდა სავსეა.', onlineOld: 'ეს მაგიდა თამაშის სხვა ვერსიით დაიწყო.', saveFailed: 'სვლა ვერ გაიგზავნა. სცადე თავიდან.', shareHint: 'სათამაშოდ მეგობრები ამ გვერდზე რედაქტორებად უნდა მოიწვიო.',
      noLine: 'კავშირი არ არის. ვცდით თავიდან…', hostAway: 'მასპინძელი გასულია', away: 'გასულია', isAway: '{name} გასულია', letBot: 'ითამაშოს კომპიუტერმა', satIn: 'სანამ არ იყავი, შენ მაგივრად კომპიუტერი თამაშობდა. შემდეგი სვლიდან შენ აგრძელებ.',
      tableGone: 'ეს მაგიდა უკვე დაიხურა.', withoutYou: 'ეს თამაში უშენოდ დაიწყო.', invitedBy: '{name} სათამაშოდ გეპატიჟება', inviteText: '{name} „ფარდაგის“ სათამაშოდ გეპატიჟება:', copied: 'ბმული დაკოპირდა. გაუგზავნე მეგობრებს.', tellText: '„ფარდაგი“, ხალიჩების ქსოვის თამაში ტელეფონზე:',
      addBot: 'კომპიუტერის დამატება', listed: 'შენი მაგიდა საერთო სიაშიც ჩანს.', resumeOnline: 'ონლაინ თამაშში დაბრუნება',
      installApk: 'ჩამოტვირთე ფარდაგის აპი და გახსენი ფაილი. Android დაყენების ნებართვას გკითხავს. ეს მხოლოდ ერთხელ დაგჭირდება: თამაში თავისით განახლდება.', getApp: 'აპის ჩამოტვირთვა', openApp: 'აპში გახსნა', updated: 'თამაში განახლდა.',
      install: 'დააყენე ტელეფონზე', installIos: 'Safari-ში დააჭირე გაზიარების ღილაკს და აირჩიე „Add to Home Screen“. ფარდაგი აპივით გაიხსნება.', installHow: 'გახსენი ბრაუზერის მენიუ და აირჩიე „Install“ ან „Add to Home Screen“. ფარდაგი აპივით გაიხსნება.',
      h1: 'მიზანი', h1t: 'მოქსოვე ფარდაგები, რომლებსაც ქულები მოაქვს. როცა ვინმე 15 ქულას ან შენს არჩეულ რაოდენობას მიაღწევს, რაუნდი ბოლომდე თამაშდება და იგებს ის, ვისაც მეტი ქულა აქვს. თანაბარი ქულისას იგებს ის, ვისაც ნაკლები ფარდაგი აქვს.',
      h2: 'შენს სვლაზე გააკეთე ერთი რამ', h2a: 'აიღე 3 სხვადასხვა ფერის ძაფი.', h2b: 'აიღე ერთი ფერის 2 ძაფი, თუ დასტაში 4 ან მეტია.', h2c: 'მოქსოვე ფარდაგი და გადაიხადე ფასი.', h2d: 'შეინახე ფარდაგი მომავლისთვის და აიღე 1 აბრეშუმი. შენახული შეიძლება იყოს 3.',
      h3: 'როგორ იკითხება ფარდაგი', h3a: 'რამდენი ქულაა', h3b: 'რა ფერს გაძლევს', h3c: 'რა ძაფი უნდა',
      h4: 'ფარდაგი ხარჯს აბრუნებს', h4t: 'ყოველი მოქსოვილი ფარდაგი თავისი ფერის ფასს 1‑ით ამცირებს თამაშის ბოლომდე. ფოჩებზე უკვე შენი ფასი წერია, ამიტომ თამაშისას ის კლებულობს.',
      h5: 'აბრეშუმი და ზღვარი', h5t: 'აბრეშუმი ნებისმიერ ფერს ცვლის. სვლის ბოლოს 10 ძაფზე მეტი ვერ გექნება.',
      h6: 'დამკვეთები', h6t: 'ყველა დამკვეთს გარკვეული ფარდაგების ნახვა უნდა. როცა ყველა გექნება, თავად გეწვევა და 3 ქულას მოგიტანს. ერთ სვლაზე ერთი სტუმარი.',
      got: 'გასაგებია',
    },
  };
  const NAMES = {
    en: {
      patrons: { winemaker: 'The winemaker', captain: 'The captain', bride: 'The bride', shepherd: 'The shepherd', singer: 'The singer', doctor: 'The doctor', grandmother: 'The grandmother', astronomer: 'The astronomer', violinist: 'The violinist', baker: 'The baker' },
      computer: { keto: 'Keto', zaza: 'Zaza', lali: 'Lali' },
      designs: ['Village stripes', 'Little diamonds', 'Four goats', 'Ripples', 'Night stars', 'Birds and trees', 'Flames', 'Crossroads', 'Town medallion', 'Three stars', 'Hooked diamond', 'Twin moons', 'Flowering tree', 'Six wheels', 'Palace star', 'Sunburst', 'Pomegranate garden', 'Royal crown'],
      colors: ['red', 'blue', 'yellow', 'green', 'brown', 'silk'],
    },
    ka: {
      patrons: { winemaker: 'მეღვინე', captain: 'კაპიტანი', bride: 'პატარძალი', shepherd: 'მწყემსი', singer: 'მომღერალი', doctor: 'ექიმი', grandmother: 'ბებია', astronomer: 'ასტრონომი', violinist: 'მევიოლინე', baker: 'მეპურე' },
      computer: { keto: 'კეტო', zaza: 'ზაზა', lali: 'ლალი' },
      designs: ['სოფლის ზოლები', 'პატარა რომბები', 'ოთხი თხა', 'ტალღები', 'ღამის ვარსკვლავები', 'ჩიტები და ხეები', 'ალი', 'გზაჯვარედინი', 'მედალიონი', 'სამი ვარსკვლავი', 'კაუჭიანი რომბი', 'ტყუპი მთვარე', 'აყვავებული ხე', 'ექვსი ბორბალი', 'სასახლის ვარსკვლავი', 'მზის სხივები', 'ბროწეულის ბაღი', 'სამეფო გვირგვინი'],
      colors: ['წითელი', 'ლურჯი', 'ყვითელი', 'მწვანე', 'ყავისფერი', 'აბრეშუმი'],
    },
  };
  let lang = 'en';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // Values are escaped: names are typed by people.
  function t(key, vars) {
    let s = WORDS[lang][key] ?? WORDS.en[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => esc(vars[k] ?? ''));
    return s;
  }
  root.Words = { t, esc, WORDS, names: () => NAMES[lang], get lang() { return lang; }, set lang(v) { lang = WORDS[v] ? v : 'en'; } };
})(typeof self !== 'undefined' ? self : globalThis);
