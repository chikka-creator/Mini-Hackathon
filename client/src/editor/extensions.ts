import { acceptCompletion, autocompletion } from '@codemirror/autocomplete';
import { indentWithTab } from '@codemirror/commands';
import { css as cssLang } from '@codemirror/lang-css';
import { html as htmlLang, htmlLanguage } from '@codemirror/lang-html';
import { javascript as jsLang } from '@codemirror/lang-javascript';
import { Prec, type Extension } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import {
  abbreviationTracker,
  balanceInward,
  balanceOutward,
  decrementNumber1,
  emmetCompletionSource,
  EmmetKnownSyntax,
  evaluateMath,
  expandAbbreviation,
  goToNextEditPoint,
  goToPreviousEditPoint,
  goToTagPair,
  incrementNumber1,
  removeTag,
  splitJoinTag,
  toggleComment as emmetToggleComment,
  wrapWithAbbreviation,
} from '@emmetio/codemirror6-plugin';

export type CodeTab = 'html' | 'css' | 'js';

export interface ShortcutItem {
  keys: string;
  desc: string;
  example: string;
}

export const HTML_SHORTCUTS: ShortcutItem[] = [
  { keys: '! + Tab / Enter', desc: 'Template HTML5 lengkap', example: '<!DOCTYPE html>...' },
  { keys: 'tag + Tab / Enter', desc: 'Buat tag pembuka & penutup otomatis', example: 'h1, p, main, a, img, button' },
  { keys: '.nama + Tab / Enter', desc: 'Buat <div class="nama">', example: '.card -> <div class="card"></div>' },
  { keys: 'tag.class#id + Tab', desc: 'Tag dengan class & id sekaligus', example: 'main.card#profil' },
  { keys: 'parent>child*N + Tab', desc: 'Tag bersarang & dikali N buah', example: 'ul.skills>li*3' },
  { keys: 'a+b + Tab / Enter', desc: 'Tag sejajar (sibling)', example: 'h1+p+a' },
  { keys: 'tag{Teks} + Tab / Enter', desc: 'Tag langsung berisi teks', example: 'h1{Halo Dunia}' },
  { keys: 'tag[attr=val] + Tab', desc: 'Tag dengan atribut kustom', example: 'a[href=https://github.com]' },
  { keys: 'input:email / :text', desc: 'Shortcut tipe input & link:css', example: '<input type="email">' },
  { keys: 'Ketik <tag>', desc: 'Auto-close & auto-rename tag pasangan', example: 'Ubah <h1> ikut ubah </h1>' },
  { keys: 'Ctrl + E', desc: 'Expand singkatan Emmet di posisi kursor', example: 'Berguna untuk teks hasil paste' },
  { keys: 'Ctrl + /', desc: 'Toggle komentar HTML / CSS / JS', example: '<!-- komentar -->' },
  { keys: 'Alt + Shift + A', desc: 'Bungkus teks/tag terpilih dengan tag Emmet', example: 'Pilih teks -> div.box' },
  { keys: 'Alt + Shift + R / J / M', desc: 'Hapus tag / Split-Join tag / Lompat ke tag pasangan', example: 'Navigasi cepat tag HTML' },
  { keys: 'Alt + ↑ / ↓ | Shift+Alt+↓', desc: 'Pindah baris / Duplikat baris', example: 'Shortcut editor ala VS Code' },
];

const htmlEmmetCompletion = htmlLanguage.data.of({
  autocomplete: emmetCompletionSource,
});

export function getEditorExtensions(tab: CodeTab): Extension[] {
  if (tab === 'html') {
    return [
      htmlLang({ autoCloseTags: true, matchClosingTags: true }),
      htmlEmmetCompletion,
      autocompletion({ activateOnTyping: true, defaultKeymap: true }),
      Prec.high(
        abbreviationTracker({
          syntax: EmmetKnownSyntax.html,
          mark: true,
          previewEnabled: true,
          markTagPairs: true,
          previewOpenTag: true,
          autoRenameTags: true,
          autocompleteTab: true,
        })
      ),
      wrapWithAbbreviation('Alt-Shift-a'),
      Prec.high(
        keymap.of([
          { key: 'Enter', run: acceptCompletion },
          { key: 'Mod-e', run: expandAbbreviation },
          { key: 'Mod-/', run: emmetToggleComment },
          { key: 'Alt-Shift-ArrowRight', run: balanceOutward },
          { key: 'Alt-Shift-ArrowLeft', run: balanceInward },
          { key: 'Alt-Shift-r', run: removeTag },
          { key: 'Alt-Shift-j', run: splitJoinTag },
          { key: 'Alt-Shift-m', run: goToTagPair },
          { key: 'Mod-Alt-ArrowRight', run: goToNextEditPoint },
          { key: 'Mod-Alt-ArrowLeft', run: goToPreviousEditPoint },
          { key: 'Mod-Alt-ArrowUp', run: incrementNumber1 },
          { key: 'Mod-Alt-ArrowDown', run: decrementNumber1 },
        ])
      ),
      Prec.low(keymap.of([indentWithTab])),
    ];
  }

  if (tab === 'css') {
    return [
      cssLang(),
      autocompletion({ activateOnTyping: true, defaultKeymap: true }),
      Prec.high(
        abbreviationTracker({
          syntax: EmmetKnownSyntax.css,
          mark: true,
          previewEnabled: true,
          autocompleteTab: true,
        })
      ),
      Prec.high(
        keymap.of([
          { key: 'Enter', run: acceptCompletion },
          { key: 'Mod-e', run: expandAbbreviation },
          { key: 'Mod-/', run: emmetToggleComment },
          { key: 'Mod-Alt-ArrowUp', run: incrementNumber1 },
          { key: 'Mod-Alt-ArrowDown', run: decrementNumber1 },
          { key: 'Alt-Shift-e', run: evaluateMath },
        ])
      ),
      Prec.low(keymap.of([indentWithTab])),
    ];
  }

  return [
    jsLang(),
    autocompletion({ activateOnTyping: true, defaultKeymap: true }),
    Prec.low(keymap.of([indentWithTab])),
  ];
}
