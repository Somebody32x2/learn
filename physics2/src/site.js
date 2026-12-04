/**
 * Site identity. Chapters, the hero figure and the legend live in src/lessons/index.js.
 */
export const site = {
  id: 'physics2', // localStorage namespace for quiz progress; unique per site
  title: 'Physics II', // tab titles, sidebar and contents header
  code: 'PHYS 1742', // course code
  color: '#f29a8a', // the class's chalk on the hub's board (menu pages, sidebar)
  blurb:
    'A visual head start on the whole course: charges and fields, circuits, magnetism and induction, light and optics, and the first quantum ideas, each chapter ending in a short checkpoint.',
  // 60 x 36 chalk line drawing (chrome.css): a dipole's field lines between its two charges
  mark: '<svg viewBox="0 0 60 36"><path d="M18 18L19.5 14.8L21 12L22.5 9.6L24 7.7L25.5 6.1L27 5.1L28.5 4.4L30 4.2L31.5 4.4L33 5.1L34.5 6.1L36 7.7L37.5 9.6L39 12L40.5 14.8L42 18" class="t w"/><path d="M18 18L19.5 16.6L21 15.4L22.5 14.3L24 13.5L25.5 12.8L27 12.4L28.5 12.1L30 12L31.5 12.1L33 12.4L34.5 12.8L36 13.5L37.5 14.3L39 15.4L40.5 16.6L42 18" class="t w"/><path d="M18 18L19.5 19.4L21 20.6L22.5 21.7L24 22.5L25.5 23.2L27 23.6L28.5 23.9L30 24L31.5 23.9L33 23.6L34.5 23.2L36 22.5L37.5 21.7L39 20.6L40.5 19.4L42 18" class="t w"/><path d="M18 18L19.5 21.2L21 24L22.5 26.4L24 28.4L25.5 29.9L27 30.9L28.5 31.6L30 31.8L31.5 31.6L33 30.9L34.5 29.9L36 28.4L37.5 26.4L39 24L40.5 21.2L42 18" class="t w"/><path d="M2 18L10 18" class="t w"/><path d="M50 18L58 18" class="t w"/><circle cx="14" cy="18" r="4.2" class="dot"/><circle cx="46" cy="18" r="4.2"/><path d="M43.5 18L48.5 18" class="t"/></svg>',
};
