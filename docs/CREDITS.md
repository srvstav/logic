# Credits and licenses

## Screensaver

- **The branching eye.** The SWC is a cobalt-filled dCH neuron from the blowfly *Calliphora vicina*, reconstructed from light microscopy. Credit A. Borst and J. Haag, [*The intrinsic electrophysiological characteristics of fly lobula plate tangential cells: I. Passive membrane properties*](https://pubmed.ncbi.nlm.nih.gov/9001975/), the [NeuroMorpho.Org dCH-cobalt record](https://neuromorpho.org/neuron_info.jsp?neuron_name=dCH-cobalt) (RRID:SCR_002145, [CC BY 4.0](https://neuromorpho.org/useterm.jsp)), [Tecuatl, Ljungquist and Ascoli (2024)](https://doi.org/10.1096/fba.2024-00048), and the [Open Source Brain redistribution](https://github.com/OpenSourceBrain/NeuroMorpho/blob/master/SWC/dCH-cobalt.CNG.swc) via the [citable release](https://www.zenodo.org/badge/latestdoi/7588559). This reconstruction depicts one visual interneuron in the lobula plate. The renderer interpolates along traced parent–child segments. Irregular, spatially clustered inputs drive a simplified leaky graph model, with attenuated spread between adjacent trace points. Light and timing depict modeled graded activity in arbitrary units. For recordings of graded visual responses, see [Haag, Vermeulen and Borst (1999)](https://pubmed.ncbi.nlm.nih.gov/10596834/).
- **Gravitational lensing.** The shader integrates an idealized nonrotating Schwarzschild ray model. The emission, color and background stars are artistic, and the integration uses finite steps.
- **Flow.** A D2Q9 lattice Boltzmann solver with single-relaxation-time collision, a bounce-back cylinder, periodic transverse boundaries and an approximate outlet. The displayed scalar is the signed vorticity.
- **The Lorenz attractor.** See E. N. Lorenz, [*Deterministic Nonperiodic Flow*](https://journals.ametsoc.org/view/journals/atsc/20/2/1520-0469_1963_020_0130_dnf_2_0_co_2.xml).
- **DNA at atomic scale.** Drew et al., [1BNA, B-DNA dodecamer](https://doi.org/10.2210/pdb1BNA/pdb), a 1.90 Å X-ray structure from the Worldwide Protein Data Bank ([CC0](https://www.wwpdb.org/about/usage-policies)). The renderer uses the 486 polymer atom coordinates. Covalent bonds are inferred from atom types and distances. Dotted links mark short contacts between complementary base-pair atoms. Radii, colors and lighting are illustrative.
- **Open ocean.** A sum of directional deep-water waves with the dispersion relation ω² = gk. The sky, lighting and small-scale flecks are illustrative.

## Solar observations

The solar imagery in the original project comes from [NASA's Scientific Visualization Studio release 3999](https://svs.gsfc.nasa.gov/3999/), visualized by Tom Bridgman from NASA/SDO AIA observations. Logic uses frames 00800 at [30.4 nm](https://svs.gsfc.nasa.gov/vis/a000000/a003900/a003999/AIA304AugustCME.00800.jpg) and [17.1 nm](https://svs.gsfc.nasa.gov/vis/a000000/a003900/a003999/AIA171AugustCME.00800.jpg) from August 31, 2012. The images are resized and converted to WebP. The lens composites these two views locally. See [NASA media usage](https://www.nasa.gov/nasa-brand-center/images-and-media/).

## Connectomics

The directed subgraph uses the FlyWire Consortium's female adult fly brain snapshot FAFB v783. Credit Dorkenwald et al., *Neuronal wiring diagram of an adult brain*, [Nature 634, 124–138 (2024)](https://doi.org/10.1038/s41586-024-07558-y), and Schlegel et al., [whole-brain cell-type annotation](https://doi.org/10.1038/s41586-024-07686-5). The input tables are [connections_princeton.csv.gz](https://storage.googleapis.com/flywire-data/codex/data/fafb/783/connections_princeton.csv.gz) and [consolidated_cell_types.csv.gz](https://storage.googleapis.com/flywire-data/codex/data/fafb/783/consolidated_cell_types.csv.gz). FlyWire publishes these data under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). See the [FlyWire principles](https://flywire.ai/principles.html) and [citation guide](https://codex.flywire.ai/about_flywire).

## Models and type

- Leaky integrate-and-fire model. [Gerstner et al., *Neuronal Dynamics*, §1.3](https://neuronaldynamics.epfl.ch/online/Ch1.S3.html).
- Newton basins. [MIT OpenCourseWare, *Newton Iterations*](https://ocw.mit.edu/courses/18-04-complex-variables-with-applications-fall-1999/pages/study-materials/newton/).
- [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) and [Instrument Serif](https://github.com/Instrument/instrument-serif) ship with their SIL Open Font License notices in [assets/fonts](assets/fonts).

## Engineering archive

Archive images retain their original licenses. Files were converted to WebP and presentation crops, grading and shader treatments are applied. Adapted CC BY-SA images remain under the same CC BY-SA license. No endorsement is implied.

- **CMS detector** — SimonWaldherr. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Original source](https://commons.wikimedia.org/wiki/File:CERN_LHC_CMS_11.jpg). Packaged size: 720 × 480.
- **Wendelstein 7-X** — SimonWaldherr. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Original source](https://commons.wikimedia.org/wiki/File:Wendelstein_7-X.jpg). Packaged size: 640 × 480.
- **Webb primary mirror** — NASA/MSFC/David Higginbotham. [Public domain](https://commons.wikimedia.org/wiki/File:James_Webb_Primary_Mirror.jpg). [Original source](https://commons.wikimedia.org/wiki/File:James_Webb_Primary_Mirror.jpg). Packaged size: 721 × 480.
- **NIF target chamber** — Lawrence Livermore National Security. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). [Original source](https://commons.wikimedia.org/wiki/File:National_Ignition_Facility%27s_target_chamber.jpg). Packaged size: 721 × 480.
- **Millau Viaduct** — W. Bulach. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Original source](https://commons.wikimedia.org/wiki/File:00_0237_Millau_-_D%C3%A9partement_Aveyron.jpg). Packaged size: 720 × 480.
- **Bacterial ribosome · 4V9D** — RCSB PDB / PDB-101. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Original source](https://pdb101.rcsb.org/global-health/antimicrobial-resistance/drugs/antibiotics/protein-synthesis/ribosome/ribosome). Packaged size: 1170 × 646.

Code dependency: [Three.js](https://github.com/mrdoob/three.js), MIT. Scientific visual references: [CERN detector structure](https://cms.cern/about/detector), [ITER magnet systems](https://www.iter.org/machine/magnets), [RCSB PDB-101](https://pdb101.rcsb.org/). These references inform subject selection; the engine does not claim to simulate their physics.
