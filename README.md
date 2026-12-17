# Curt’s portfolio

## Add an EE project page

Copy `projects/project-1/index.html` into the next project folder and update its card in `index.html`. The title, overview, and design targets establish what the board is meant to do. Use **Design** for the architecture and trade-offs, **Bring-up / Validation** for tests with conditions and results, and **Conclusion** for lessons and changes for the next revision. Add annotated figures or bench captures to those sections when they’re ready to share.

The project page uses `assets/ee-project.css` and `assets/ee-project.js` for layout and docking. In both viewer URLs, change `board=diki-diki` to the ID of the project’s board in the PCB gallery. The embedded viewer shows a labeled sample until a matching preview is published. For DIKI-DIKI, the private preview source goes in `pcbs/diki-diki/previews/board.json` in `portfolio-data`, with a matching entry in `pcbs/gallery.json`. Keep original fabrication exports in the private repository.

For projects with a populated PCB, the DIKI-DIKI page also shows how to point `data-assembly` at a published `pcb-previews/<board-id>.mesh.gz` and switch between the assembly and Workbench views. The private repository documents how to convert the original STEP locally. For projects without an assembly, keep the Workbench iframe and omit the assembly stage, view switch, and assembly script. The viewer shows only the available board and schematic views. Public schematic previews are downloadable.
