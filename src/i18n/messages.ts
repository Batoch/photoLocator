export const LANGUAGES = [
  { code: "en", label: "English", locale: "en-US" },
  { code: "fr", label: "Français", locale: "fr-FR" },
  { code: "ko", label: "한국어", locale: "ko-KR" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

const en = {
  docTitle: "Photo Locator - Find where your photos were taken",
  metaDesc:
    "Upload a photo to find out where it was taken. Reads the EXIF GPS data and shows it on an interactive map.",
  language: "Language",
  title: "Where was this photo taken?",
  subtitle: "Drag a photo here or select one to show where it was taken on the map.",
  drop: "Drop the photo here",
  pick: "Click or drag a photo",
  formats: "JPEG, PNG, HEIC, TIFF — The photo must contain GPS data",
  privacy: "GPS data is extracted directly in your browser. No image is sent to a server.",
  footer: "100% local processing — No data sent",
  newPhoto: "New photo",
  location: "Location",
  lat: "Latitude:",
  lon: "Longitude:",
  alt: "Altitude:",
  openMaps: "Open in Google Maps",
  analyzing: "Reading metadata...",
  noLocation: "No location available",
  mapPlaceholder: "The map will appear once the GPS coordinates are extracted",
  errNoGps: "This photo has no GPS data. Try a photo taken with a smartphone that had location enabled.",
  errRead: "Couldn't read this image's metadata. The file may be corrupted or in an unsupported format.",
};

export type MessageKey = keyof typeof en;

export const messages: Record<Lang, Record<MessageKey, string>> = {
  en,
  fr: {
    docTitle: "Photo Locator - Trouvez où vos photos ont été prises",
    metaDesc:
      "Uploadez une photo pour découvrir où elle a été prise. Extraction des données GPS EXIF et affichage sur carte interactive.",
    language: "Langue",
    title: "Où cette photo a-t-elle été prise ?",
    subtitle: "Glissez une photo ou sélectionnez-en une pour afficher son emplacement sur la carte.",
    drop: "Déposez la photo ici",
    pick: "Cliquez ou glissez une photo",
    formats: "JPEG, PNG, HEIC, TIFF — La photo doit contenir des données GPS",
    privacy:
      "Les données GPS sont extraites directement dans votre navigateur. Aucune image n'est envoyée sur un serveur.",
    footer: "Traitement 100% local — Aucune donnée envoyée",
    newPhoto: "Nouvelle photo",
    location: "Localisation",
    lat: "Latitude :",
    lon: "Longitude :",
    alt: "Altitude :",
    openMaps: "Ouvrir dans Google Maps",
    analyzing: "Analyse des métadonnées...",
    noLocation: "Aucune localisation disponible",
    mapPlaceholder: "La carte s'affichera une fois les coordonnées GPS extraites",
    errNoGps:
      "Cette photo ne contient pas de données GPS. Essayez une photo prise avec un smartphone ayant la géolocalisation activée.",
    errRead:
      "Impossible de lire les métadonnées de cette image. Le fichier est peut-être corrompu ou dans un format non supporté.",
  },
  ko: {
    docTitle: "Photo Locator - 사진을 찍은 장소 찾기",
    metaDesc: "사진을 올리면 촬영 장소를 알려 드립니다. EXIF GPS 정보를 읽어 인터랙티브 지도에 표시합니다.",
    language: "언어",
    title: "이 사진은 어디에서 찍었을까요?",
    subtitle: "사진을 끌어다 놓거나 선택하면 촬영 위치를 지도에 표시합니다.",
    drop: "여기에 사진을 놓으세요",
    pick: "클릭하거나 사진을 끌어다 놓으세요",
    formats: "JPEG, PNG, HEIC, TIFF — 사진에 GPS 정보가 있어야 합니다",
    privacy: "GPS 정보는 브라우저에서 직접 추출되며, 이미지는 서버로 전송되지 않습니다.",
    footer: "100% 로컬 처리 — 데이터가 전송되지 않습니다",
    newPhoto: "새 사진",
    location: "위치",
    lat: "위도:",
    lon: "경도:",
    alt: "고도:",
    openMaps: "Google 지도에서 열기",
    analyzing: "메타데이터 분석 중...",
    noLocation: "위치 정보를 찾을 수 없습니다",
    mapPlaceholder: "GPS 좌표를 추출하면 지도가 표시됩니다",
    errNoGps: "이 사진에는 GPS 정보가 없습니다. 위치 서비스가 켜진 스마트폰으로 찍은 사진을 사용해 보세요.",
    errRead: "이 이미지의 메타데이터를 읽을 수 없습니다. 파일이 손상되었거나 지원되지 않는 형식일 수 있습니다.",
  },
};
