## ADDED Requirements

### Requirement: The trace command suggests annotations for ATMs and door candidates
After tracing, the command SHALL print suggested annotations, in the frontmatter format of a note, for each ATM icon inside the building and each light block that straddles an outer wall of the floor area. An ATM SHALL be suggested with kind `atm`, and a light block with kind `candidate` and a label naming the wall it is on. Positions SHALL be in plan coordinates. The command SHALL NOT write suggestions into the plan file or into any note.

#### Scenario: Inside ATM
- **WHEN** the Lombank screenshot is traced
- **THEN** the output includes one suggested `atm` annotation within 10 units of (765, 699)

#### Scenario: Outside ATM is ignored
- **WHEN** a screenshot shows a green ATM icon outside the building
- **THEN** no annotation is suggested for it

#### Scenario: Bank and store icons are ignored
- **WHEN** a screenshot shows a bank or store icon
- **THEN** no annotation is suggested for it

#### Scenario: Door candidates
- **WHEN** the Richardson screenshot is traced
- **THEN** the output includes two suggested `candidate` annotations, one on the west wall and one on the east wall

#### Scenario: Nothing to suggest
- **WHEN** a screenshot has no inside ATM and no light block on an outer wall
- **THEN** the command says that it found no features and still writes the plan

### Requirement: Suggestions can be produced without writing a plan
The command SHALL accept an option that prints the suggested annotations for a screenshot and writes no file, and with that option SHALL NOT require an output path.

#### Scenario: Features only
- **WHEN** the command is run with the features option on a screenshot whose plan already exists
- **THEN** the suggestions are printed and the existing plan is unchanged

### Requirement: Detection sizes can be adjusted
The command SHALL accept options for the size range of a door candidate, with defaults that match the five existing screenshots.

#### Scenario: Defaults on the existing screenshots
- **WHEN** each of the five existing screenshots is traced with default options
- **THEN** the suggested candidates number 2 for Richardson, 1 for Fleeca, 2 for Payday Loans, 1 for ShoreFront and 1 for Lombank, and the suggested ATMs number 1 each for Lombank, ShoreFront and Payday Loans and none for the other two
