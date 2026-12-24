# Toda una vida

A small reader for an encrypted book, at https://lenngel.github.io/toda-una-vida/

`book.bin` is a JSON file with every page, sealed with AES-GCM: 12 bytes of nonce and then the ciphertext. The key travels in the part of the link after `#`, which browsers never send to the server, and it is not in this repository. The rest of the address is the page and the section: `#<key>/<page>/<section>`. `book.bin` is generated elsewhere; `index.html`, `style.css` and `reader.js` are edited here. The font is EB Garamond, under the licence in `font/OFL.txt`.

`palio.svg` is the drawing that starts and stops `sumomo-march/march.mp3`, an original march composed by Sumomo; `march.py`, next to it, plays it with fluidsynth. No YouTube player: Migue does not want its ads.
