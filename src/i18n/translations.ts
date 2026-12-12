import type { MuseumLanguage } from '../types/museum';

export const BENGALI_DEFAULT_DEDICATION =
  'তোমার সাথে কাটানো প্রতিটি মুহূর্ত আমার সবচেয়ে প্রিয় শিল্পকর্ম।';
export const BENGALI_DEFAULT_PROPOSAL = 'তুমি কি চিরকাল আমার হয়ে থাকবে? 💍';

export interface MuseumTranslations {
  header: {
    forBy: string;
    guidedTour: string;
    stopTour: string;
    tourShort: string;
    stopShort: string;
    walkLive: string;
    liveTogether: string;
    themeSunlit: string;
    themeMidnight: string;
    themeSunset: string;
    movingIntoPlace: string;
    switchLangAria: string;
    switchThemeAria: string;
    muteAria: string;
    unmuteAria: string;
    customize: string;
  };
  welcome: {
    subtitle: string;
    defaultHeading: string;
    bodyPrefix: string;
    bodySuffix: string;
    enterButton: string;
    hint: string;
  };
  dock: {
    showControls: string;
    hideControls: string;
    walkTogether: string;
    carry: string;
    hug: string;
    kiss: string;
    propose: string;
    slowDance: string;
    foreheadKiss: string;
    heartHands: string;
    giveRose: string;
    romanticChat: string;
    teaTime: string;
    candlelightDinner: string;
    sendNote: string;
    finale: string;
    madeWithLove: string;
    admin: string;
  };
  notePopover: {
    quickNotes: string[];
    placeholderPrefix: string;
    send: string;
  };
  finalePrompt: {
    answerLong: string;
    answerShort: string;
    keepsakeLong: string;
    keepsakeShort: string;
  };
  proposal: {
    forHer: string;
    defaultQuestion: string;
    yesBtn: string;
    noBtn: string;
    noPrompts: string[];
    acceptedTitle: string;
    officialKeepsake: string;
    celebrateBtn: string;
    screenshotBtn: string;
    screenshotHint: string;
    closeAria: string;
  };
  lightbox: {
    memoryLabel: (index: number) => string;
    replacePhoto: string;
    closeAria: string;
  };
  liveRoom: {
    eyebrow: string;
    title: string;
    subtitle: string;
    controllingLabel: string;
    connected: string;
    waiting: string;
    connecting: string;
    solo: string;
    startRoom: string;
    restartRoom: string;
    copyLink: string;
    copied: string;
    roomPlaceholder: string;
    join: string;
    disconnect: string;
    closeAria: string;
  };
  bubbles: {
    pleaseSayYes: string;
    carryingYou: string;
    comeHere: string;
    mwah: string;
    walkingBesideYou: string;
    yesForever: string;
    foreverStartsNow: string;
    teaBoy: string;
    teaGirl: string;
    dinnerBoy: string;
    dinnerGirl: string;
    chatScript: Array<{ sender: 'iqbal' | 'afrin'; text: string }>;
  };
}

export function getTranslations(
  lang: MuseumLanguage,
  names: { museumName: string; boyName: string; girlName: string },
): MuseumTranslations {
  const museum = names.museumName.trim() || (lang === 'bn' ? 'আমাদের জাদুঘর' : 'Our Museum');
  const boy = names.boyName.trim() || (lang === 'bn' ? 'আমি' : 'Me');
  const girl = names.girlName.trim() || (lang === 'bn' ? 'তুমি' : 'You');

  if (lang === 'bn') {
    return {
      header: {
        forBy: `${girl}-এর জন্য · ${boy}`,
        guidedTour: 'গাইডেড ট্যুর',
        stopTour: 'ট্যুর থামাও',
        tourShort: 'ট্যুর',
        stopShort: 'থামাও',
        walkLive: 'লাইভে হাঁটো',
        liveTogether: 'লাইভে যুক্ত',
        themeSunlit: 'সূর্যালোক',
        themeMidnight: 'মিডনাইট',
        themeSunset: 'গোধূলি',
        movingIntoPlace: 'জায়গামতো যাচ্ছি...',
        switchLangAria: 'ভাষা পরিবর্তন করো (English / বাংলা)',
        switchThemeAria: 'থিম পরিবর্তন করো',
        muteAria: 'গান বন্ধ করো',
        unmuteAria: 'রোমান্টিক গান চালু করো',
        customize: 'কাস্টমাইজ',
      },
      welcome: {
        subtitle: `আমাদের জাদুঘর · ${girl}-এর জন্য`,
        defaultHeading: `${museum} — ${girl}-এর জন্য ❤️`,
        bodyPrefix: `ভালোবাসায় সাজিয়েছেন `,
        bodySuffix: `। আমাদের স্মৃতিগুলোর মধ্য দিয়ে হেঁটে যাও, হলঘরের শেষে তোমার জন্য একটি বিশেষ সারপ্রাইজ অপেক্ষা করছে।`,
        enterButton: 'জাদুঘরে প্রবেশ করো ✨',
        hint: 'চারপাশে দেখতে ড্র্যাগ করো · জুম করতে পিঞ্চ করো · যেকোনো ছবিতে ট্যাপ করো',
      },
      dock: {
        showControls: 'কন্ট্রোল দেখাও',
        hideControls: 'কন্ট্রোল লুকাও',
        walkTogether: 'সাথে হাঁটো',
        carry: 'কোলে তোলো 🥰',
        hug: 'আলিঙ্গন ❤️',
        kiss: 'চুমু 💋',
        propose: 'প্রপোজ 💍',
        slowDance: 'রোমান্টিক নাচ 💃',
        foreheadKiss: 'কপালে চুমু 🥺',
        heartHands: 'হৃদয়ের চিহ্ন 🫶',
        giveRose: 'গোলাপ উপহার 🌹',
        romanticChat: 'রোমান্টিক আড্ডা 💬',
        teaTime: 'চা-এর আড্ডা ☕',
        candlelightDinner: 'ক্যান্ডেললাইট ডিনার 🕯️',
        sendNote: 'মিষ্টি নোট',
        finale: 'শেষ প্রান্ত',
        madeWithLove: `ভালোবাসায় তৈরি — ${boy}`,
        admin: 'অ্যাডমিন',
      },
      notePopover: {
        quickNotes: [
          'তুমিই আমার সবচেয়ে প্রিয় শিল্পকর্ম ❤️',
          'আমার হাতটা ধরো 🥺',
          'হলঘরের শেষ প্রান্তে দেখো ✨',
          `চিরকাল তোমায় ভালোবাসি, ${girl} 🌹`,
        ],
        placeholderPrefix: 'মিষ্টি নোট লিখো…',
        send: 'পাঠাও',
      },
      finalePrompt: {
        answerLong: 'সারপ্রাইজ প্রশ্নের উত্তর দাও ❤️',
        answerShort: 'সারপ্রাইজ প্রশ্ন ❤️',
        keepsakeLong: 'স্মারক দেখো ❤️',
        keepsakeShort: 'স্মারক ❤️',
      },
      proposal: {
        forHer: `${girl}-এর জন্য`,
        defaultQuestion: BENGALI_DEFAULT_PROPOSAL,
        yesBtn: 'হ্যাঁ, চিরকাল! ❤️',
        noBtn: 'না 🙈',
        noPrompts: [
          'না 🙈',
          'তুমি কি নিশ্চিত? 🥺',
          'না-তে চাপ দিও না! 😭',
          'চলো হ্যাঁ চাপ দাও ❤️',
          'বিড়ালছানাটাকে দেখো তো! 🐱💔',
        ],
        acceptedTitle: 'সে হ্যাঁ বলেছে! ❤️',
        officialKeepsake: 'অফিশিয়াল স্মারক',
        celebrateBtn: `${museum}-এ উদযাপন করো`,
        screenshotBtn: 'পরিষ্কার স্মারক ভিউ (স্ক্রিনশটের জন্য)',
        screenshotHint: 'চিরকালের শুরু এখন · বাটন দেখতে কার্ডে ট্যাপ করো',
        closeAria: 'জাদুঘরে ফিরে যাও',
      },
      lightbox: {
        memoryLabel: (index) => `স্মৃতি ${String(index).padStart(2, '0')}`,
        replacePhoto: 'ছবি পরিবর্তন করো',
        closeAria: 'ছবি বন্ধ করো',
      },
      liveRoom: {
        eyebrow: 'একসাথে লাইভ হাঁটো',
        title: 'কাপল রুম লিংক',
        subtitle:
          'দুটি ফোনে একই রুম লিংক খুলে একসাথে হাঁটো, মিষ্টি নোট পাঠাও এবং রিয়েল-টাইমে প্রপোজ করো।',
        controllingLabel: 'তুমি নিয়ন্ত্রণ করছো',
        connected: 'লাইভে যুক্ত আছে',
        waiting: 'সঙ্গীর জন্য অপেক্ষা করছি',
        connecting: 'যুক্ত হচ্ছে…',
        solo: 'সলো সঙ্গী মোড',
        startRoom: 'লাইভ রুম শুরু করো',
        restartRoom: 'রুম রিস্টার্ট করো',
        copyLink: 'ইনভাইট লিংক কপি করো',
        copied: 'কপি হয়েছে',
        roomPlaceholder: 'রুম কোড লিখো',
        join: 'যোগ দাও',
        disconnect: 'সলো মোডে ফিরে যাও',
        closeAria: 'লাইভ রুম বন্ধ করো',
      },
      bubbles: {
        pleaseSayYes: 'দয়া করে হ্যাঁ বলো 🥺',
        carryingYou: 'আবার তোমায় কোলে নিলাম 🥰',
        comeHere: 'কাছে এসো ❤️',
        mwah: 'উম্মাহ ❤️',
        walkingBesideYou: 'তোমার পাশে হাঁটছি ❤️',
        yesForever: 'হ্যাঁ, চিরকাল! ❤️',
        foreverStartsNow: 'আমাদের চিরকাল শুরু হলো! 💍❤️',
        teaBoy: 'একসাথে চা খাবে? ☕❤️',
        teaGirl: 'সবসময় তোমার সাথে ✨',
        dinnerBoy: 'প্রিয় মানুষের সাথে ক্যান্ডেললাইট ডিনার 🕯️✨',
        dinnerGirl: 'আমাদের চিরকালের জন্য 🥂❤️',
        chatScript: [
          { sender: 'iqbal', text: `এখানকার প্রতিটি ঘর আমাকে তোমার কথা মনে করায়, ${girl} ❤️` },
          { sender: 'afrin', text: 'তোমার পাশে বসে থাকাটাই আমার সবচেয়ে প্রিয় মুহূর্ত 🥰' },
          { sender: 'iqbal', text: 'এই গ্যালারির কোন স্মৃতিটা তোমার সবচেয়ে প্রিয়? ✨' },
          { sender: 'afrin', text: 'এই মুহূর্তটা—তোমার দিকে তাকিয়ে থাকা 💕' },
          { sender: 'iqbal', text: 'এই আলোর নিচে সারারাত তোমার সাথে গল্প করতে পারি 🌙' },
          { sender: 'afrin', text: 'তোমার সাথে চিরকাল থাকাই আমার স্বপ্ন ❤️' },
        ],
      },
    };
  }

  return {
    header: {
      forBy: `For ${girl} · By ${boy}`,
      guidedTour: 'Guided Tour',
      stopTour: 'Stop Tour',
      tourShort: 'Tour',
      stopShort: 'Stop',
      walkLive: 'Walk Live',
      liveTogether: 'Live Together',
      themeSunlit: 'Sunlit',
      themeMidnight: 'Midnight',
      themeSunset: 'Sunset',
      movingIntoPlace: 'Moving into place...',
      switchLangAria: 'Switch language (EN / বাংলা)',
      switchThemeAria: 'Switch 3D Museum Theme',
      muteAria: 'Mute romantic music',
      unmuteAria: 'Unmute romantic music',
      customize: 'Customize',
    },
    welcome: {
      subtitle: `${museum} · For ${girl}`,
      defaultHeading: `${museum} — For ${girl} ❤️`,
      bodyPrefix: 'Curated with love by ',
      bodySuffix:
        '. Walk through our memories and find the surprise waiting at the end of the hall.',
      enterButton: 'Tap to Enter Museum',
      hint: 'Drag to look around · Pinch to zoom · Tap any framed memory',
    },
    dock: {
      showControls: 'Show Controls',
      hideControls: 'Hide Controls',
      walkTogether: 'Walk Together',
      carry: 'Carry 🥰',
      hug: 'Hug ❤️',
      kiss: 'Kiss 💋',
      propose: 'Propose 💍',
      slowDance: 'Slow Dance 💃',
      foreheadKiss: 'Forehead Kiss 🥺',
      heartHands: 'Heart Hands 🫶',
      giveRose: 'Give Rose 🌹',
      romanticChat: 'Romantic Chat 💬',
      teaTime: 'Tea Time ☕',
      candlelightDinner: 'Candlelight Dinner 🕯️',
      sendNote: 'Send Cute Bubble',
      finale: 'Finale',
      madeWithLove: `Made with ❤️ by ${boy}`,
      admin: 'Admin',
    },
    notePopover: {
      quickNotes: [
        'You are my favorite masterpiece ❤️',
        'Hold my hand 🥺',
        'Look at the end of the hall ✨',
        `I love you forever, ${girl} 🌹`,
      ],
      placeholderPrefix: 'Send a sweet note…',
      send: 'Send',
    },
    finalePrompt: {
      answerLong: 'Answer Surprise Question ❤️',
      answerShort: 'Answer Question ❤️',
      keepsakeLong: 'View Keepsake ❤️',
      keepsakeShort: 'Keepsake ❤️',
    },
    proposal: {
      forHer: `For ${girl}`,
      defaultQuestion: 'Will you be mine forever? 🥺❤️',
      yesBtn: 'Yes ❤️',
      noBtn: 'No',
      noPrompts: [
        'No',
        'Are you sure? 🥺',
        "Don't press No! 😭",
        'Nice try, click Yes ❤️',
        'Look at the cat though! 🐱💔',
      ],
      acceptedTitle: 'She Said Yes! ❤️',
      officialKeepsake: 'Official Keepsake',
      celebrateBtn: `Celebrate in ${museum}`,
      screenshotBtn: 'Clean Keepsake View (For Screenshot)',
      screenshotHint: 'Forever starts now · Tap card to show buttons',
      closeAria: 'Return to museum',
    },
    lightbox: {
      memoryLabel: (index) => `Memory ${String(index).padStart(2, '0')}`,
      replacePhoto: 'Replace Photo',
      closeAria: 'Close memory view',
    },
    liveRoom: {
      eyebrow: 'Walk Together Live',
      title: 'Couple Room Link',
      subtitle:
        'Open this museum on two phones using the same room link to walk, send notes, and propose in real time.',
      controllingLabel: 'You are controlling',
      connected: 'Live Connected',
      waiting: 'Waiting for Partner',
      connecting: 'Connecting…',
      solo: 'Solo Companion Mode',
      startRoom: 'Start Live Room',
      restartRoom: 'Restart Room',
      copyLink: 'Copy Invite Link',
      copied: 'Copied',
      roomPlaceholder: 'Enter room code',
      join: 'Join',
      disconnect: 'Return to Solo Companion Mode',
      closeAria: 'Close live room modal',
    },
    bubbles: {
      pleaseSayYes: 'please say yes 🥺',
      carryingYou: 'carrying you again 🥰',
      comeHere: 'Come here ❤️',
      mwah: 'mwah ❤️',
      walkingBesideYou: 'Walking beside you ❤️',
      yesForever: 'Yes, forever! ❤️',
      foreverStartsNow: 'Forever starts now! 💍❤️',
      teaBoy: 'Tea for two? ☕❤️',
      teaGirl: 'Always with you ✨',
      dinnerBoy: 'Candlelight with my favorite person 🕯️✨',
      dinnerGirl: 'Cheers to us 🥂❤️',
      chatScript: [
        { sender: 'iqbal', text: `Every room here reminds me of you, ${girl} ❤️` },
        { sender: 'afrin', text: 'Sitting here with you is my favorite exhibit 🥰' },
        { sender: 'iqbal', text: 'Tell me your favorite memory in this gallery ✨' },
        { sender: 'afrin', text: 'Right now, looking at you across this table 💕' },
        { sender: 'iqbal', text: 'I could talk with you under these lights all night 🌙' },
        { sender: 'afrin', text: 'Forever sounds just right to me ❤️' },
      ],
    },
  };
}
