# Raycast Extension Word Finder

## How to install

- Clone the repository.
- Open the terminal in the cloned folder and run npm install to download the local dependencies.
- Run npm run build to compile the executable.

## How to use

- Open Raycast.
- Type "Import Extension" and press Enter.
- Select the project folder.

## Thoubleshooting

- If the extension does not work, follow these steps:
  - Go to `Manage Extensions` in Raycast and uninstall the extension if it is already installed.
  - Close the Raycast application completely.
  - Open the terminal in the cloned folder and run `npm run build` to compile the executable.
  - Open Raycast and check your extensions list to see if the extension is available, if so, go back to the first step.
  - In your terminal, run `npm run build` to compile the executable again.
  - In your terminal, run `npm run dev` to start the extension in development mode.
  - This should open a new Raycast window with the extension running. If it does not, check the terminal for any error messages and fix them.
  - If the extension is running, you can test it by typing "Word Finder" in the Raycast search bar and pressing Enter.
  - If it works, you can stop the development mode by pressing Ctrl+C in the terminal and then use the extension normally in Raycast.
