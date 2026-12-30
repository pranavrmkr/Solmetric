# Repository Guidelines

Use these starting conventions for [Solmetric](https://github.com/pranavrmkr/Solmetric). Update this guide as the project adopts a framework, development tools, and a test suite.

## Project Structure

Follow the chosen framework’s standard layout. If it leaves the layout open, use `src/` for application code, `tests/` for automated tests, and `assets/` for static resources. Group files by feature and mirror those groups in tests. For example, pair `src/import/` with `tests/import/`. Create directories only when they contain files.

## Build, Test, and Local Development

No setup, build, run, or test commands are configured. When adding the first runnable component, document the required tools and versions in `README.md`. Include exact commands to install dependencies, start the application, build it, and run the test suite. Verify each command from the project root in a clean checkout.

## Coding Style and Naming

Use the language’s standard formatter and indentation rules. Where no convention exists, use four spaces per indentation level. Choose descriptive names that reflect a module’s purpose. Commit shared formatter and lint settings alongside the code they govern.

## Testing

No test framework or coverage threshold has been set. Name tests after observable behavior, such as `rejects_empty_input`. For bug fixes, add a regression test that fails before the fix and passes afterward.

## Commits and Pull Requests

Keep commit messages short and simple. Use lowercase words without punctuation, as in `add input validation`. Commit changes normally with `git commit -m "add input validation"`. Keep each commit focused on one change.

In pull requests, explain the motivation, link related issues, and list the checks you ran and their results. Include screenshots for visible changes.
