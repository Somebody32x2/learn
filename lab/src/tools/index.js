/**
 * Every lab tool, grouped by class. A tool module exports render(page, { tool }) → cleanup?; `page` comes from
 * ui.js toolPage (controls, figure, results, notes). Titles and blurbs may use $math$.
 */
export const courses = [
  { slug: 'calc3', title: 'Calculus III', course: 'MATH 2130 \u00b7 WashU', href: '../calc3/' },
  { slug: 'matrix', title: 'Matrix Algebra', course: 'MATH 3300 \u00b7 WashU', href: '../matrix/' },
  { slug: 'foundations', title: 'Foundations of Higher Math', course: 'MATH 3010 \u00b7 WashU', href: '../foundations/' },
  { slug: 'physics2', title: 'Physics II', course: 'PHYS 1742 \u00b7 WashU', href: '../physics2/' },
  { slug: 'dsa', title: 'Data Structures & Algorithms', course: 'CSE 2407 \u00b7 WashU', href: '../dsa/' },
];

export const tools = [
  {
    id: 'flux',
    course: 'calc3',
    title: 'Flux through a surface',
    blurb: 'Any parametric surface, any field: the flux, the area, and both big theorems checked on your inputs.',
    lede: 'Pick or type a surface $\\Phi(u, v)$ and a field $\\vec F$. The surface is shaded by how much of the field crosses it, and the divergence and Stokes theorems are checked live.',
    tags: ['3D', 'Stokes', 'divergence'],
    load: () => import('./flux.js'),
  },
];
