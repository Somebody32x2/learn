/**
 * Physics II (WashU PHYS 1742), narrated lectures: the course manifest (shape: lectern/CONTRACT.md).
 *
 * The lecture version of the hub's physics2/ chapter site: one lecture per chapter (two where a chapter is long), in
 * the site's order and units. Carried-over checkpoint questions keep the site's ids (beat id = question id without
 * the chapter prefix), so progress saved by the site stays valid. Numbers come from ./model/ (tested in ./tests/).
 * Status per lecture: ./PLAN.md. Published in the hub (it replaced the old chapter site there on 2026-12-17).
 */
const L = (id, title, section, minutes, summary) => ({ id, title, section, minutes, summary, load: () => import(`./lectures/${id}.js`) });
// a lecture with its own practice deck in the final review: the topic with the lecture's id (review/<section>.js `topics`)
const P = (...args) => ({ ...L(...args), practice: args[0] });

export default {
  slug: 'physics2',
  title: 'Physics II',
  course: 'PHYS 1742 · WashU',
  color: '#f29a8a', // Physics II's chalk color on the hub (coral)
  blurb:
    'The whole of Physics II as narrated, animated lectures: charge and fields, circuits, magnetism and induction, light and optics, photons, atoms and nuclei. ' +
    'Each lecture builds the picture first, writes the equation as it is explained, works an exam-style example, and stops for you to try it.',
  units: [
    {
      title: 'Start here',
      lectures: [
        L('overview', 'The big picture', 'Start', 20, 'A map of the whole semester: how charge, fields, circuits, magnetism, light and quanta connect.'),
      ],
    },
    {
      title: 'Electric fields',
      practice: { review: 'electric', summary: 'Exam-style questions on charge, fields, Gauss’s law and potential, each with a step-by-step solution.' },
      lectures: [
        P('charge', 'Charge & Coulomb’s law', 'Ch. 1', 25, 'Two kinds of charge, conservation and quantization, the inverse-square force between point charges, the ratio habit, and superposition.'),
        P('field', 'The electric field', 'Ch. 2', 30, 'The field as force per coulomb: point charges, superposition, field lines, the zero-field point, and charges flying through uniform fields.'),
        P('gauss', 'Gauss’s law', 'Ch. 3', 30, 'Flux through a surface, Gauss’s law, choosing a Gaussian surface, conductors, and the fields of spheres, lines and sheets.'),
        P('potential', 'Electric potential', 'Ch. 4', 30, 'Potential as a height map: volts, equipotentials, E as the downhill slope, energy conservation with qV, and electron-volts.'),
      ],
    },
    {
      title: 'Circuits',
      practice: { review: 'circuits', summary: 'Exam-style questions on capacitors, current, DC circuits and RC circuits, each with a step-by-step solution.' },
      lectures: [
        P('capacitance', 'Capacitors', 'Ch. 5', 30, 'Two plates with equal and opposite charge: Q = CV, the parallel-plate formula, where the energy is stored, pulling the plates apart (connected vs isolated), dielectrics, and series/parallel combinations.'),
        P('current', 'Current & resistance', 'Ch. 6', 30, 'Current as charge flow and slow electron drift (I = neAv_d), resistance and resistivity, Ohm’s law and the non-ohmic filament, power three ways, emf and internal resistance, and the potential around a loop.'),
        P('dc-circuits', 'DC circuits', 'Ch. 7', 30, 'Series and parallel, equivalent resistance, bulb brightness from power, reducing networks, Kirchhoff’s junction and loop rules, and wiring ammeters and voltmeters.'),
        P('rc', 'RC circuits', 'Ch. 8', 30, 'Charging and discharging through a resistor: the time constant τ = RC, reading the exponentials, the t = 0 and long-time shortcuts, and where the energy goes.'),
      ],
    },
    {
      title: 'Magnetism',
      lectures: [
        L('magnetic-force', 'Magnetic force', 'Ch. 9', 30, 'A magnetic field pushes sideways on moving charges and currents: the right-hand rule, circles and helices, mass spectrometers, forces and torques on wires and loops.'),
        L('magnetic-sources', 'Where magnetic fields come from', 'Ch. 10', 30, 'Currents make magnetic fields: circles around a wire, forces between parallel currents, a dipole from a loop, a uniform field inside a solenoid, and Ampère’s law.'),
        L('induction', 'Induction', 'Ch. 11', 30, 'A changing magnetic flux makes an emf: Faraday and Lenz, motional emf, generators and transformers.'),
        L('inductance', 'Inductance & oscillations', 'Ch. 12', 30, 'Self-inductance and back emf, RL transients, energy in the magnetic field, and LC oscillations.'),
      ],
    },
    {
      title: 'Light & optics',
      lectures: [
        L('em-waves', 'Electromagnetic waves', 'Ch. 13', 30, 'Light as travelling E and B fields: c = fλ, the spectrum, energy and intensity, and polarization.'),
        L('rays', 'Reflection, refraction & lenses', 'Ch. 14', 30, 'Reflection, Snell’s law, dispersion, total internal reflection and fibres, and images from mirrors and thin lenses.'),
        L('interference', 'Interference', 'Ch. 15', 30, 'Two waves add crest by crest: path differences of whole wavelengths give bright fringes, half wavelengths dark ones; Young’s double slit (d sin θ = mλ, Δy = λL/d) and thin-film colors from 2nt and half-wave flips.'),
        L('diffraction', 'Diffraction', 'Ch. 16', 30, 'Single-slit minima, gratings and missing orders, and the resolution limit of a circular aperture.'),
      ],
    },
    {
      title: 'Quantum & nuclear',
      lectures: [
        L('photons', 'Photons', 'Ch. 17', 35, 'Light comes in lumps: blackbody radiation, E = hf, the photoelectric effect (work function, threshold, stopping potential), photon momentum, Compton scattering and wave-particle duality.'),
        L('atoms', 'Atoms & matter waves', 'Ch. 18', 30, 'Line spectra, Bohr’s energy levels and transitions, and matter waves.'),
        L('nuclear', 'Nuclear physics', 'Ch. 19', 30, 'The nucleus and the strong force, mass defect and binding energy, why fusion and fission release energy, alpha/beta/gamma decay on the N–Z chart, and the decay law with half-life, activity and carbon dating.'),
      ],
    },
    {
      title: 'Reference',
      lectures: [
        L('equations', 'Equation sheet in words', 'Reference', 20, 'Every major equation of the course: what it relates, how it scales, its units, and where it was taught.'),
      ],
    },
  ],
  review: {
    title: 'Final review',
    note: 'The problem bank: exam-style questions and worked problems for every unit, plus problems that chain several units together.',
    sections: [
      { id: 'electric', title: 'Electric fields', summary: 'Coulomb forces and superposition, fields of charges, lines and plates, Gauss’s law, potential and energy.', load: () => import('./review/electric.js') },
      { id: 'circuits', title: 'Circuits', summary: 'Capacitors and dielectrics, current and resistance, Kirchhoff’s rules, bulbs and meters, RC charging.', load: () => import('./review/circuits.js') },
      { id: 'magnetism', title: 'Magnetism and induction', summary: 'Forces on charges and wires, fields of currents, Faraday and Lenz, inductance and LC oscillations.', load: () => import('./review/magnetism.js') },
      { id: 'optics', title: 'Light & optics', summary: 'EM waves and polarizers, Snell’s law, lenses and mirrors, interference, diffraction and gratings.', load: () => import('./review/optics.js') },
      { id: 'quantum', title: 'Quantum & nuclear', summary: 'Photons and the photoelectric effect, Bohr levels and spectra, matter waves and uncertainty, binding energy, decay and half-life.', load: () => import('./review/quantum.js') },
      { id: 'cumulative', title: 'Cumulative: problems across units', summary: 'Problems that carry one unit’s answer into the next: mass spectrometers, RC energy, spectra through gratings, matter waves.', load: () => import('./review/cumulative.js') },
    ],
  },
};
