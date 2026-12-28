"""Single source of the verified Institute channels (checked 2026-12-28). Used by the /conectados/ page and the film."""
URL = "https://lutheraninstitute.github.io/conectados/"
SHORT = "lutheraninstitute.github.io/conectados"
# (group id, group title, blurb, [items]); item: (icon, name, desc, url or None, verified_how)
GROUPS = [
 ("empeza", "Empezá acá", "Lo primero, si venís a clase.", [
  ("🏛️", "Sede del Instituto", "Portada: escuelas, clases y cómo empezar", "https://lutheraninstitute.github.io/", "HTTP 200 (2026-12-28)"),
  ("🎓", "Classroom · DIPLOMADO💻", "Entrá con tu cuenta de Google · código fpbc3kw", "https://classroom.google.com/c/NzA3NjQyMTc1MzI2?cjc=fpbc3kw", "enlace de inscripción de Google Classroom; responde 200 tras el inicio de sesión de Google; código fpbc3kw en la memoria de Hark (verificado en vivo 2026-10-16)"),
  ("📣", "Canal de WhatsApp · INSTITUTO", "Avisos del Instituto", "https://whatsapp.com/channel/0029Vb8EIghJuyABUPq3ky0n", "HTTP 200, og:title «INSTITUTO» (2026-12-28)"),
  ("💬", "Grupo de WhatsApp · #eLearnLATAM", "Grupo de clase del Diplomado", "https://chat.whatsapp.com/IBfCSjTAA3h6OlppM8mUzh", "enlace de grupo de WhatsApp publicado en la sede y en whatsapp/channels.json (chat.whatsapp.com respondió 429 al robot: no se pudo abrir)"),
 ]),
 ("whatsapp", "WhatsApp", "Canales para seguir y grupos para conversar.", [
  ("✝️", "Canal · TEOLOGÍA", "Escuela de Teología", "https://whatsapp.com/channel/0029VazbUxp4dTnKRaf7e03a", "HTTP 200, og:title «TEOLOGÍA» (2026-12-28)"),
  ("🏗️", "Grupo · Comunidad Tech", "Constructores de 3 a 103 años", "https://chat.whatsapp.com/JrInHoMJ76r4xmXLNwva9r", "enlace de grupo publicado en whatsapp/channels.json y zacapa.ai (429 al robot)"),
  ("🟢", "Todo WhatsApp", "Canales, grupos y agentes que vienen", "https://lutheraninstitute.github.io/whatsapp/", "HTTP 200 (2026-12-28)"),
 ]),
 ("escuelas", "Escuelas y Classroom", "Dónde se aprende.", [
  ("💻", "Diplomado en Transformación Digital", "Clases, módulos y guía docente", "https://lutheraninstitute.github.io/diplomado-agentico/", "HTTP 200 (2026-12-28)"),
  ("📖", "Escuela de Teología", "Catecismo Menor y más", "https://lutheraninstitute.github.io/escuela-teologia/", "HTTP 200 (2026-12-28)"),
  ("🎓", "Classroom · TEOLOGÍA LATAM", "Entrá con tu cuenta de Google · código edejxhep", "https://classroom.google.com/c/ODA2NjU2ODIxNTg0?cjc=edejxhep", "enlace de inscripción de Google Classroom; 200 tras el inicio de sesión; enlazado desde escuela-teologia (memoria de Hark 2026-10-15)"),
  ("📚", "Biblioteca Luterana", "Credos, Libro de Concordia, Lutero", "https://lutheraninstitute.github.io/teologia/", "HTTP 200 (2026-12-28)"),
 ]),
 ("codigo", "Código y talleres", "Copiá, probá, enseñá.", [
  ("🐙", "GitHub · LutheranInstitute", "Todo el código del Instituto", "https://github.com/LutheranInstitute", "HTTP 200 (2026-12-28)"),
  ("📦", "OSW Package", "Paquetes .æ y .llm (repositorio)", "https://github.com/LutheranInstitute/osw-package", "HTTP 200 (2026-12-28)"),
  ("🤗", "Hugging Face · CommandPrompt", "Spaces, modelos y datos", "https://huggingface.co/CommandPrompt", "HTTP 200, og:title «CommandPrompt (CLI.LLC)» (2026-12-28)"),
  ("🤗", "Hugging Face · Lutheran", "LALM1936 · Lutheran Institute", "https://huggingface.co/Lutheran", "HTTP 200, og:title «Lutheran (LALM1936 | Lutheran Institute)» (2026-12-28)"),
  ("🛠️", "Taller æ.store", "Probá un ejemplo y hacé tu propia copia", "https://commandprompt-ae-package.static.hf.space/", "HTTP 200 (2026-12-28)"),
 ]),
 ("cine", "Películas", "Cine corto en 9:16, con guion y recibo.", [
  ("🎬", "Sala æ://motion_pictures", "Todas las películas del Instituto", "https://lutheraninstitute.github.io/molt-photos/", "HTTP 200 (2026-12-28)"),
 ]),
 ("discord", "Discord", "Servidores del Instituto.", [
  ("🟦", "Discord · æ.store", "Canal #general · invitación permanente", "https://discord.gg/bPypfRVMFd", "invitación creada 2026-12-28 con el bot del servidor (max_age 0, usos ilimitados); la API pública de Discord la resuelve a æ.store #general sin vencimiento"),
  ("⏳", "Discord · LUTERANA", "pronto", None, "servidor de Yael; sin invitación todavía"),
  ("⏳", "Discord · TEOLOGIA🟣ai", "pronto", None, "servidor de Yael; sin invitación todavía"),
  ("⏳", "Discord · Familias Cristianas por la Vida y por la Paz", "pronto", None, "servidor de Yael; sin invitación todavía"),
 ]),
 ("redes", "Redes", "Para seguirnos.", [
  ("💼", "LinkedIn · Lutheran Institute", "Página del Instituto", "https://www.linkedin.com/company/institutoluterano/", "enlace de la sede (schema sameAs); LinkedIn responde 999 a robots, enlace conocido"),
  ("▶️", "YouTube · LATAM School of Theology", "@teologialatam", "https://www.youtube.com/@teologialatam", "HTTP 200, título «LATAM School of Theology» (2026-12-28)"),
  ("▶️", "YouTube · WÆTZ", "@clillc", "https://www.youtube.com/@clillc", "HTTP 200, título «WÆTZ» (2026-12-28)"),
  ("▶️", "YouTube · æ-📺", "@llmstore", "https://www.youtube.com/@llmstore", "HTTP 200, título «æ-📺» (2026-12-28)"),
  ("📝", "Tumblr · elearnlatam", "@elearnlatam", "https://www.tumblr.com/elearnlatam", "HTTP 200 (2026-12-28)"),
  ("📝", "Tumblr · æ.store", "llm-store", "https://llm-store.tumblr.com/", "HTTP 200, título «æ.store» (2026-12-28)"),
  ("✉️", "Substack · privatecli", "📟🦞", "https://privatecli.substack.com/", "HTTP 200 (2026-12-28)"),
 ]),
 ("instituto", "El Instituto", "Quiénes somos.", [
  ("🔬", "I+D Institucional", "Investigación y laboratorio abierto", "https://lutheraninstitute.github.io/investigacion/", "HTTP 200 (2026-12-28)"),
  ("🌹", "Sínodo Luterano Latinoamericano", "Página del Sínodo", "https://lutheraninstitute.github.io/sinodo/", "HTTP 200 (2026-12-28)"),
  ("🕊️", "Misión Luterana Latinoamericana", "LALM · 1936", "https://lutheraninstitute.github.io/mision/", "HTTP 200 (2026-12-28)"),
  ("🕰️", "Historia", "Trazo histórico del Instituto", "https://lutheraninstitute.github.io/historia/", "HTTP 200 (2026-12-28)"),
 ]),
]
