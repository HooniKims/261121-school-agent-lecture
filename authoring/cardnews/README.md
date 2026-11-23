# 솔빛연습학교 카드뉴스 이미지

공개용 파일은 `public/art/cardnews/`에 있다. 아래 문구를 Codex 내장 ImageGen에 파일별로 한 번씩 보내 원화를 만들었다. 그림의 색감과 질감은 기존 `public/art/foundation-cover.webp`, `public/art/foundation-worksheet.webp`, `public/art/concepts/kit-*.webp`의 축소본으로 참고했다. 채택한 PNG 원화는 [originals](originals/)에 보관한다.

Pillow의 Lanczos로 카드뉴스 그림 5장을 800×800 RGB, 책상 배경을 950×633 RGB로 맞췄다. 로봇 두 장은 원화의 알파 채널에서 희미한 바깥 잡음을 걷어내고, 본체를 최대 518px에 맞춰 600×600 RGBA 중앙에 놓았다. WebP로 변환할 때 색상은 품질 89부터 파일 크기에 맞게 조정했고 알파는 손실 없이 보존했다.

`app-icon.png`는 설치된 ChatGPT 앱 번들의 `Contents/Resources/electron.icns`에서 `iconutil -c iconset`으로 추출한 256×256 PNG다. `app-new.png`는 컴퓨터 조작 도구에서 ChatGPT Work 앱(`com.openai.codex`) 접근이 제한되어 생략했다. 실습용 빈 폴더 `authoring/cardnews/솔빛연습학교 홍보/`는 준비했다.

## `photo-gate.webp`

Warm editorial miniature diorama handcrafted from felt, pressed paper and cut card, same tactile paper fibers, muted teal/mustard/sage and warm ivory palette as the reference (reference is style only). Fictional contemporary Korean middle school called Solbit Practice School, with no written name shown. It should look like an illustration, not photography. Square 1:1 frame, opaque edge to edge, decisive subject centered with safe padding, readable at 90px. No lettering, labels, text, numbers, watermarks, or logos anywhere. Scene: view from just outside an open simple teal school gate toward the four-story warm brick and cream main building of a fictional Korean middle school. The entrance path and gate are clearly visible as a matched pair, with a couple of small paper trees on each side. Early-morning sunlight. Blank or absent signage.

## `photo-library.webp`

Square 1:1 opaque warm cut-paper and pressed-felt editorial illustration of an EMPTY Korean middle-school library named Solbitmaru, fictional. Match the tactile handmade paper grain and muted teal, mustard, warm wood, ivory and sage from the style reference (use the materials only). Floor-to-ceiling shelves packed with simple colored book spines, a prominent cozy teal window bench beside three big sunny windows, honey-colored table with just one open book. Center the room with readable shelves and window seating at 90px. The library is EMPTY with zero characters, no human, no robot, no pets. No text, lettering, signs, numbers, marks on book spines, logos, watermarks. Full edge-to-edge opaque composition.

## `photo-reading.webp`

Warm editorial miniature diorama handcrafted from felt, pressed paper and cut card, same tactile paper fibers, muted teal/mustard/sage and warm ivory palette as the reference (reference is style only). Fictional contemporary Korean middle school called Solbit Practice School, with no written name shown. It should look like an illustration, not photography. Square 1:1 frame, opaque edge to edge, decisive subject centered with safe padding, readable at 90px. No lettering, labels, text, numbers, watermarks, or logos anywhere. Scene: morning reading period in a Korean middle-school classroom seen from the rear, three or four students as small anonymous felt figures with backs to the camera, deliberately no visible faces, quietly reading open cream books at separate desks. Warm morning window light, notebook-scale detail, blank chalkboard. Make open books and quiet classroom distinct.

## `photo-club.webp`

Warm editorial miniature diorama handcrafted from felt, pressed paper and cut card, same tactile paper fibers, muted teal/mustard/sage and warm ivory palette as the reference (reference is style only). Fictional contemporary Korean middle school called Solbit Practice School, with no written name shown. It should look like an illustration, not photography. Square 1:1 frame, opaque edge to edge, decisive subject centered with safe padding, readable at 90px. No lettering, labels, text, numbers, watermarks, or logos anywhere. Scene: the school's cheerful band club rehearsal. One small teal drum kit and one ochre electric guitar are unmistakably featured in the foreground, with two small anonymous felt students seen from behind or at a distant sideways angle, music stands with blank paper, cheerful daylight. Simple arrangement that reads as band club at tiny card size.

## `photo-lunch.webp`

Warm editorial miniature diorama handcrafted from felt, pressed paper and cut card, same tactile paper fibers, muted teal/mustard/sage and warm ivory palette as the reference (reference is style only). Fictional contemporary Korean middle school called Solbit Practice School, with no written name shown. It should look like an illustration, not photography. Square 1:1 frame, opaque edge to edge, decisive subject centered with safe padding, readable at 90px. No lettering, labels, text, numbers, watermarks, or logos anywhere. Scene: a clearly segmented gray-teal school lunch tray seen close up from slightly above. Korean school meal with white rice, a round soup bowl, orange-red kimchi, green vegetables and a warm braised side dish, all sculpted in tactile paper and felt. Center the whole tray and show its edge with small breathing room, use an ivory cafeteria table.

## `foundation-cardnews.webp`

Create a wide 3:2 landscape slide background in the exact paper-diorama palette and framing of the reference desk-and-printer illustration. Match the existing visible wooden school desk entering from the right and lower edge at the same diagonal, viewed obliquely from above. Populate only the lower right with several unmistakable square loose cards with blank textured edges, a couple of small square illustrated school snapshots (simple gate, library in photographic paper frames, no text), and two colored pencils. A single neat cluster, no printer, no robot, no hands, no lettering. Preserve about the left 55% and upper-left two thirds as empty warm light cream paper with matching fine grain. Light, natural edges; feather the distant desk edge into warm cream paper along the left and top, subtle contact shadow, keep the original desk composition. No frames or graphics in the empty area. Opaque.

## `robot-cards.webp`

New isolated full-body paper diorama sprite of the exact same friendly toy robot as the cover reference: rounded deep teal body/head, warm cream face with small expressive black eyes and coral cheeks, two round ochre details and a single round mustard antenna; smooth felt/paper edges and lightly textured warm soft light. Single centered silhouette with full limbs and head completely inside a square composition, roughly 12 percent clear margin. Actual transparent background outside the one character and its held prop, no floor/backdrop, no text, no brand. Pose: the robot looks down thoughtfully, holding up one crisp, clearly square cream picture card with a broad blank center and a simple teal corner block. Both hands gently hold the card and its front is readable as a single square. Do not include a magnifier or any other object.

## `robot-ask.webp`

New isolated full-body paper diorama sprite of the exact same friendly toy robot as the cover reference: rounded deep teal body/head, warm cream face with small expressive black eyes and coral cheeks, two round ochre details and a single round mustard antenna; smooth felt/paper edges and lightly textured warm soft light. Single centered silhouette with full limbs and head completely inside a square composition, roughly 12 percent clear margin. Actual transparent background outside the one character and its held prop, no floor/backdrop, no text, no brand. Pose: the robot raises one hand with a little open palm as if asking the teacher for clarification, head tilted very slightly, other hand naturally lowered. No card, no bubble, no question mark, no other symbols or objects.

