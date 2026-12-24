# Toda una vida

A small reader for an encrypted book, at https://lenngel.github.io/toda-una-vida/

`book.bin` is a JSON file with every page, sealed with AES-GCM: 12 bytes of nonce and then the ciphertext. The key travels in the part of the link after `#`, which browsers never send to the server, and it is not in this repository. The rest of the address is the page and the section: `#<key>/<page>/<section>`. `march.bin`, sealed the same way, is the music. Both are generated elsewhere; `index.html`, `style.css` and `reader.js` are edited here. The font is EB Garamond, under the licence in `font/OFL.txt`.

The button at the bottom right writes a letter: the browser seals it with the public half of the mailbox key (ECDH P-256 and AES-GCM) and leaves it as an issue in a private repository, with a token that only reaches that repository. The address, the token and the public key are in the sealed book. Letters change nothing on the site.

`palio.svg` is the drawing that starts and stops the music, and sways to its beat. `sumomo-march/march.mp3` is an original march composed by Sumomo, kept although the site no longer plays it; `march.py`, next to it, plays it with fluidsynth. No YouTube player: Migue does not want its ads.
