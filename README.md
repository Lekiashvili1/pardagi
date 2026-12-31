# Pardagi (ფარდაგი)

A carpet weaving strategy game for one to four players, in English and Georgian.

**Play: https://lekiashvili1.github.io/pardagi/**

Collect dyed yarn, weave carpets that make the next ones cheaper, and win over patrons. When someone reaches 15 points, the round is played out and the most points win.

- Against the computer, on one phone passed around, or online with friends
- To play online, start a table and send the invitation link
- **Android:** install [pardagi.apk](https://lekiashvili1.github.io/pardagi/pardagi.apk) once. **iPhone:** open the link in Safari, tap Share, then Add to Home Screen
- New versions arrive by themselves, and it also works without internet

## თამაში

ხალიჩების ქსოვის სტრატეგიული თამაში ერთიდან ოთხ მოთამაშემდე. ონლაინ სათამაშოდ გახსენი მაგიდა და მეგობრებს ბმული გაუგზავნე.

## Files

`skins/` holds the three card styles (woven, enamel, illustration): 270 pictures and the code that draws them with the live price. The choice is made in Settings and is only a look, it never changes a game.

Plain web pages, no build tools needed to run it. `js/engine.js` holds the rules, `js/ai.js` the computer players, `js/carpet.js` draws the carpets, `js/rooms-open.js` and `js/net.js` handle online tables. Online tables use free public message servers, so names and moves are not private.

The fonts, Overlock and Noto Sans Georgian, are under the SIL Open Font License (see `fonts/`).
