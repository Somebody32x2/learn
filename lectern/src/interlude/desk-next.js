/**
 * The page's Next on the tablet's desk (desk/): while a page sets one (the practice view: the next question), every
 * paper it puts on the desk (paper.js putOnDesk) shows a Next button there, whatever the card is. Kept apart from
 * paper.js so the view sets it without loading the paper.
 *
 *   setDeskNext(fn | null)   fn() moves on; null: no Next
 *   deskNext() → fn | null
 */
let next = null;

export const setDeskNext = (fn) => {
  next = typeof fn === 'function' ? fn : null;
};
export const deskNext = () => next;
