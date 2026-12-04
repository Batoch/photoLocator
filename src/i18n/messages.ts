export const LANGUAGES = [
  { code: "en", label: "English", locale: "en-US" },
  { code: "fr", label: "Français", locale: "fr-FR" },
  { code: "ko", label: "한국어", locale: "ko-KR" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

/**
 * UI strings. `{name}` placeholders are filled by t(key, { name }).
 * Keys ending in `_one` / `_other` are plural forms, picked by tn(key, count).
 */
const en = {
  docTitle: "Photo Locator - Find where your photos were taken",
  metaDesc:
    "Drop photos to find out where they were taken. Reads the EXIF GPS data in your browser and shows it on an interactive map.",
  language: "Language",

  // Landing
  title: "Where were these photos taken?",
  subtitle: "Drag photos here or select some to show where they were taken on the map.",
  drop: "Drop the photos here",
  pick: "Click or drag photos",
  formats: "JPEG, PNG, HEIC, AVIF, WebP, TIFF — Photos must contain GPS data",
  pasteHint: "You can also paste an image with Ctrl+V.",
  privacy:
    "Your photos never leave your browser. Only if you turn on addresses are the coordinates (not the photos) sent to OpenStreetMap.",
  footer: "Photos processed locally — nothing is uploaded",

  // Photo list
  photoCount_one: "{n} photo",
  photoCount_other: "{n} photos",
  addPhotos: "Add photos",
  clearAll: "Clear all",
  removePhoto: "Remove {name}",
  analyzing: "Reading metadata...",
  statusNoGps: "No GPS data",
  statusError: "Unreadable file",
  sharedLocation: "Shared location",

  // Location
  location: "Location",
  lat: "Latitude:",
  lon: "Longitude:",
  alt: "Altitude:",
  heading: "Direction:",
  headingMagnetic: "magnetic",
  cardinals: "N,NE,E,SE,S,SW,W,NW",

  // Address
  showAddress: "Show the address",
  addressConsent: "Sends the coordinates (not the photo) to OpenStreetMap.",
  addressLoading: "Looking up the address…",
  addressError: "Address unavailable",
  addressNone: "No address at this spot",
  hideAddresses: "Turn off addresses",

  // Actions
  copyCoords: "Copy:",
  copyDecimal: "Decimal",
  copyDMS: "Degrees (DMS)",
  copied: "Copied!",
  yourTime: "your time: {time}",
  openIn: "Open in:",
  googleMaps: "Google Maps",
  appleMaps: "Apple Maps",
  osm: "OpenStreetMap",
  share: "Share the location",
  linkCopied: "Link copied",
  shareTitle: "Photo location",
  stripGps: "Download without GPS",
  stripGpsHint: "Lossless copy without the location; date and camera are kept.",
  stripGpsReencode: "Download without GPS (JPEG)",
  stripGpsReencodeHint: "Converted to JPEG, without any metadata.",

  // Technical details
  details: "Technical details",
  camera: "Camera",
  lens: "Lens",
  focalLength: "Focal length",
  focalEquiv: "{mm} mm equiv.",
  aperture: "Aperture",
  shutter: "Shutter speed",
  iso: "ISO",
  dimensions: "Dimensions",
  fileSize: "File size",
  software: "Software",

  // Preview
  previewLoading: "Preparing the preview…",
  previewUnavailable: "No preview for this format",
  previewThumbnail: "Low-resolution preview",

  // No GPS
  noGpsTitle: "No location in this photo",
  noExifExplain:
    "This file has no metadata at all. It was probably sent through an app that removes it (WhatsApp, Messenger, Instagram, Facebook, Signal…), or it is a screenshot.",
  noGpsExplainCamera:
    "This photo has metadata ({camera}) but no position: location was probably turned off in the camera.",
  noGpsExplain: "This photo has metadata but no position: location was probably turned off in the camera.",
  locationRemovedExplain:
    "The position was removed from this photo (its GPS fields are empty). The Android photo picker does this, as do some apps when sharing.",
  tipsTitle: "How to get a photo with its location",
  tipAndroid:
    "On Android, choose the photo with Files (Browse › DCIM › Camera) rather than with the Photos or Gallery picker, which removes the location.",
  tipOriginal:
    "Use the original file from the phone or camera (AirDrop, USB cable, download from Google Photos or iCloud).",
  tipWhatsapp: "In WhatsApp, send the photo as a document rather than as a photo.",
  tipIphone: "On iPhone, when sharing, tap Options and turn on Location.",
  tipCamera: "Turn on location in the camera settings for your next photos.",
  errRead: "Couldn't read this file. It may be corrupted or in an unsupported format.",

  // Map
  noLocation: "No location available",
  mapPlaceholder: "The map will appear once the GPS coordinates are extracted",

  // Theme
  themeLabel: "Theme: {mode}",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",

  // App updates
  updateAvailable: "A new version is available.",
  reload: "Reload",
};

export type MessageKey = keyof typeof en;

export const messages: Record<Lang, Record<MessageKey, string>> = {
  en,
  fr: {
    docTitle: "Photo Locator - Trouvez où vos photos ont été prises",
    metaDesc:
      "Déposez des photos pour découvrir où elles ont été prises. Les données GPS EXIF sont lues dans votre navigateur et affichées sur une carte interactive.",
    language: "Langue",

    title: "Où ces photos ont-elles été prises ?",
    subtitle: "Glissez des photos ou sélectionnez-en pour afficher leur emplacement sur la carte.",
    drop: "Déposez les photos ici",
    pick: "Cliquez ou glissez des photos",
    formats: "JPEG, PNG, HEIC, AVIF, WebP, TIFF — Les photos doivent contenir des données GPS",
    pasteHint: "Vous pouvez aussi coller une image avec Ctrl+V.",
    privacy:
      "Vos photos ne quittent jamais votre navigateur. Seulement si vous activez les adresses, les coordonnées (pas les photos) sont envoyées à OpenStreetMap.",
    footer: "Photos traitées localement — rien n'est envoyé",

    photoCount_one: "{n} photo",
    photoCount_other: "{n} photos",
    addPhotos: "Ajouter des photos",
    clearAll: "Tout effacer",
    removePhoto: "Retirer {name}",
    analyzing: "Analyse des métadonnées...",
    statusNoGps: "Pas de données GPS",
    statusError: "Fichier illisible",
    sharedLocation: "Lieu partagé",

    location: "Localisation",
    lat: "Latitude :",
    lon: "Longitude :",
    alt: "Altitude :",
    heading: "Direction :",
    headingMagnetic: "magnétique",
    cardinals: "N,NE,E,SE,S,SO,O,NO",

    showAddress: "Afficher l'adresse",
    addressConsent: "Envoie les coordonnées (pas la photo) à OpenStreetMap.",
    addressLoading: "Recherche de l'adresse…",
    addressError: "Adresse indisponible",
    addressNone: "Aucune adresse à cet endroit",
    hideAddresses: "Désactiver les adresses",

    copyCoords: "Copier :",
    copyDecimal: "Décimal",
    copyDMS: "Degrés (DMS)",
    copied: "Copié !",
    yourTime: "chez vous : {time}",
    openIn: "Ouvrir dans :",
    googleMaps: "Google Maps",
    appleMaps: "Plans",
    osm: "OpenStreetMap",
    share: "Partager le lieu",
    linkCopied: "Lien copié",
    shareTitle: "Lieu de la photo",
    stripGps: "Télécharger sans GPS",
    stripGpsHint: "Copie sans perte, sans la position ; la date et l'appareil sont conservés.",
    stripGpsReencode: "Télécharger sans GPS (JPEG)",
    stripGpsReencodeHint: "Convertie en JPEG, sans aucune métadonnée.",

    details: "Détails techniques",
    camera: "Appareil",
    lens: "Objectif",
    focalLength: "Focale",
    focalEquiv: "équiv. {mm} mm",
    aperture: "Ouverture",
    shutter: "Vitesse",
    iso: "ISO",
    dimensions: "Dimensions",
    fileSize: "Taille du fichier",
    software: "Logiciel",

    previewLoading: "Préparation de l'aperçu…",
    previewUnavailable: "Pas d'aperçu pour ce format",
    previewThumbnail: "Aperçu basse résolution",

    noGpsTitle: "Aucune position dans cette photo",
    noExifExplain:
      "Ce fichier n'a aucune métadonnée. Il a probablement été envoyé par une application qui les supprime (WhatsApp, Messenger, Instagram, Facebook, Signal…), ou c'est une capture d'écran.",
    noGpsExplainCamera:
      "Cette photo a des métadonnées ({camera}) mais pas de position : la localisation était sans doute désactivée dans l'appareil photo.",
    noGpsExplain:
      "Cette photo a des métadonnées mais pas de position : la localisation était sans doute désactivée dans l'appareil photo.",
    locationRemovedExplain:
      "La position a été retirée de cette photo (ses champs GPS sont vides). Le sélecteur de photos d'Android fait cela, tout comme certaines applications lors d'un partage.",
    tipAndroid:
      "Sur Android, choisissez la photo avec Fichiers (Parcourir › DCIM › Camera) plutôt qu'avec le sélecteur Photos ou Galerie, qui retire la position.",
    tipsTitle: "Comment obtenir une photo avec sa position",
    tipOriginal:
      "Utilisez le fichier d'origine du téléphone ou de l'appareil (AirDrop, câble USB, téléchargement depuis Google Photos ou iCloud).",
    tipWhatsapp: "Dans WhatsApp, envoyez la photo comme document plutôt que comme photo.",
    tipIphone: "Sur iPhone, au moment du partage, touchez Options et activez Position.",
    tipCamera: "Activez la localisation dans les réglages de l'appareil photo pour vos prochaines photos.",
    errRead: "Impossible de lire ce fichier. Il est peut-être corrompu ou dans un format non supporté.",

    noLocation: "Aucune localisation disponible",
    mapPlaceholder: "La carte s'affichera une fois les coordonnées GPS extraites",

    themeLabel: "Thème : {mode}",
    themeSystem: "Système",
    themeLight: "Clair",
    themeDark: "Sombre",

    updateAvailable: "Une nouvelle version est disponible.",
    reload: "Recharger",
  },
  ko: {
    docTitle: "Photo Locator - 사진을 찍은 장소 찾기",
    metaDesc:
      "사진을 올리면 촬영 장소를 알려 드립니다. 브라우저에서 EXIF GPS 정보를 읽어 인터랙티브 지도에 표시합니다.",
    language: "언어",

    title: "이 사진들은 어디에서 찍었을까요?",
    subtitle: "사진을 끌어다 놓거나 선택하면 촬영 위치를 지도에 표시합니다.",
    drop: "여기에 사진을 놓으세요",
    pick: "클릭하거나 사진을 끌어다 놓으세요",
    formats: "JPEG, PNG, HEIC, AVIF, WebP, TIFF — 사진에 GPS 정보가 있어야 합니다",
    pasteHint: "Ctrl+V로 이미지를 붙여넣을 수도 있습니다.",
    privacy:
      "사진은 브라우저 밖으로 나가지 않습니다. 주소 표시를 켠 경우에만 좌표(사진 제외)가 OpenStreetMap으로 전송됩니다.",
    footer: "사진은 로컬에서 처리되며 업로드되지 않습니다",

    photoCount_one: "사진 {n}장",
    photoCount_other: "사진 {n}장",
    addPhotos: "사진 추가",
    clearAll: "모두 지우기",
    removePhoto: "{name} 삭제",
    analyzing: "메타데이터 분석 중...",
    statusNoGps: "GPS 정보 없음",
    statusError: "읽을 수 없는 파일",
    sharedLocation: "공유된 위치",

    location: "위치",
    lat: "위도:",
    lon: "경도:",
    alt: "고도:",
    heading: "방향:",
    headingMagnetic: "자북 기준",
    cardinals: "북,북동,동,남동,남,남서,서,북서",

    showAddress: "주소 보기",
    addressConsent: "좌표(사진 제외)를 OpenStreetMap으로 전송합니다.",
    addressLoading: "주소를 찾는 중…",
    addressError: "주소를 가져올 수 없습니다",
    addressNone: "이 위치에는 주소가 없습니다",
    hideAddresses: "주소 표시 끄기",

    copyCoords: "복사:",
    copyDecimal: "십진수",
    copyDMS: "도분초 (DMS)",
    copied: "복사됨!",
    yourTime: "내 시간: {time}",
    openIn: "열기:",
    googleMaps: "Google 지도",
    appleMaps: "Apple 지도",
    osm: "OpenStreetMap",
    share: "위치 공유",
    linkCopied: "링크가 복사되었습니다",
    shareTitle: "사진 촬영 위치",
    stripGps: "GPS 없이 다운로드",
    stripGpsHint: "위치만 제거한 무손실 사본이며, 날짜와 카메라 정보는 유지됩니다.",
    stripGpsReencode: "GPS 없이 다운로드 (JPEG)",
    stripGpsReencodeHint: "모든 메타데이터를 제거한 JPEG로 변환합니다.",

    details: "상세 정보",
    camera: "카메라",
    lens: "렌즈",
    focalLength: "초점 거리",
    focalEquiv: "35mm 환산 {mm} mm",
    aperture: "조리개",
    shutter: "셔터 속도",
    iso: "ISO",
    dimensions: "해상도",
    fileSize: "파일 크기",
    software: "소프트웨어",

    previewLoading: "미리보기 준비 중…",
    previewUnavailable: "이 형식은 미리보기를 지원하지 않습니다",
    previewThumbnail: "저해상도 미리보기",

    noGpsTitle: "이 사진에는 위치 정보가 없습니다",
    noExifExplain:
      "이 파일에는 메타데이터가 전혀 없습니다. 메타데이터를 삭제하는 앱(카카오톡, WhatsApp, Instagram, Facebook 등)으로 전송되었거나 스크린샷일 가능성이 높습니다.",
    noGpsExplainCamera:
      "이 사진에는 메타데이터({camera})는 있지만 위치 정보가 없습니다. 카메라의 위치 서비스가 꺼져 있었던 것 같습니다.",
    noGpsExplain:
      "이 사진에는 메타데이터는 있지만 위치 정보가 없습니다. 카메라의 위치 서비스가 꺼져 있었던 것 같습니다.",
    locationRemovedExplain:
      "이 사진에서 위치 정보가 삭제되었습니다 (GPS 항목이 비어 있음). Android 사진 선택 도구나 일부 앱이 공유할 때 이렇게 합니다.",
    tipAndroid:
      "Android에서는 위치 정보를 삭제하는 사진/갤러리 선택 도구 대신 파일 앱(찾아보기 › DCIM › Camera)으로 사진을 선택하세요.",
    tipsTitle: "위치 정보가 있는 사진을 얻는 방법",
    tipOriginal: "휴대폰이나 카메라의 원본 파일을 사용하세요 (AirDrop, USB 케이블, Google 포토나 iCloud에서 다운로드).",
    tipWhatsapp: "카카오톡이나 WhatsApp에서는 사진 대신 파일(문서)로 보내세요.",
    tipIphone: "iPhone에서는 공유할 때 옵션을 눌러 위치를 켜세요.",
    tipCamera: "다음 사진을 위해 카메라 설정에서 위치 서비스를 켜세요.",
    errRead: "이 파일을 읽을 수 없습니다. 파일이 손상되었거나 지원되지 않는 형식일 수 있습니다.",

    noLocation: "위치 정보를 찾을 수 없습니다",
    mapPlaceholder: "GPS 좌표를 추출하면 지도가 표시됩니다",

    themeLabel: "테마: {mode}",
    themeSystem: "시스템",
    themeLight: "라이트",
    themeDark: "다크",

    updateAvailable: "새 버전이 있습니다.",
    reload: "새로고침",
  },
};
