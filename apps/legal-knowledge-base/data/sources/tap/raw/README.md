This folder accepts raw CUAD v1 files from The Atticus Project. Obtain the archive from its official source, review the dataset license and attribution requirements, unzip it, and place the extracted contents here.

Expected files/folders after extraction may include:

CUAD_v1.json
CUAD_v1_README.txt
master_clauses.csv
full_contract_txt/
full_contract_pdf/
Excel files or spreadsheet folders if included

Keep the raw files unchanged after placing them here. `npm run tap:import -- --target=raw` reads this folder and writes normalized deterministic JSON artifacts under `../build/normalized/`; `npm run tap:build-runtime -- --target=raw` builds the runtime in `../build/runtime/`.
