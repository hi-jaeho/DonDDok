# Repository Guidelines

## Project Structure

DonDDok is a stock-investing support service. The root `README.md` introduces the project. The repository currently contains no application source, tests, assets, or build configuration. When adding the first application module, follow the chosen framework’s directory conventions and document where source files, tests, and assets belong in the README.

## Build, Test, and Run Locally

The repository currently defines no build, test, or start commands. When adding working code, document the exact commands for installing dependencies, running the service locally, building it, and running tests. Include required runtime versions and environment variable names so contributors can reproduce the setup.

## Coding Style and Naming

Use the chosen language’s standard formatter and linter when introducing source code. Commit their configuration and document how to run them. Follow the language’s indentation and naming conventions consistently. Use descriptive names for files, modules, and tests so readers can tell what each one does.

## Testing

The project has yet to adopt a test framework or set a coverage threshold. When introducing a test suite, follow the framework’s file naming conventions and name tests after the behavior they verify. Add regression tests for bug fixes and cover relevant boundary cases for new features. Include the test results or manual verification steps in the pull request.

## Commits and Pull Requests

Git history contains only `Initial commit`, so no commit message convention is established. Use short, descriptive subjects such as `Document local setup`. In pull requests, summarize what changed and why, link any related issue, and include screenshots for visible interface changes.

## Configuration

Keep real API keys and credentials out of Git. Use placeholders in any committed configuration example.
