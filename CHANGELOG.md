# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/en/1.0.0/)
and this project adheres to [Semantic Versioning](http://semver.org/spec/v2.0.0.html).

## [0.7.2] - 2025-10-20

- Lowered minimum VS Code version requirement from ^1.105.0 to ^1.43.0 for broader compatibility (supports VS Code from April 2020 onwards).

## [0.7.1] - 2025-10-20

- Very minor fixes to package.json metadata.

## [0.7.0] - 2025-10-20

- Webroot detection (asp.webroot or automatic web.config fallback).
- Smart include resolution for `<!-- #include virtual="...">` and `<script runat="server" src="...">` under webroot.
- Document links for includes and script sources (clickable paths).
- Recognizes `<script runat="server" language="vbscript|javascript">`.
- Basic type inference for variable assignments (Set var = New ClassName).
- Workspace-wide reference scanning across includes and associated files.
- Custom asp file extension recognition via files.associations.

## [0.6.1] - 2022-11-01

- Fix for includes not working. Thank you [robert-dejong](https://github.com/zbecknell/asp-classic-support/pull/22)!

## [0.6.0] - 2022-10-27

- Fix an issue with disappearing symbols (another thanks to [AlmarAubel](https://github.com/zbecknell/asp-classic-support/pull/18)!)
- Add support for nested includes (thank you [robert-dejong](https://github.com/zbecknell/asp-classic-support/pull/20))
- Fix for snippet bug (thank you [m-bilgi](https://github.com/zbecknell/asp-classic-support/pull/21))
- Fix to stop the extension output popping up when the extension activates.

## [0.5.3] - 2022-10-20

- Fix incorrect hover documentation. Thank you [AlmarAubel](https://github.com/zbecknell/asp-classic-support/pull/16)!

## [0.5.2] - 2022-03-24

- Fix virtual paths regression.

## [0.5.1] - 2022-03-09

- Fix for taking over HTML files.

## [0.5.0] - 2022-02-19

- Autogenerate function parameters for docs when typing `'''`.
- More documentation.
- Better handling of scope for completions.
- Handle virtual paths.

## [0.4.1] - 2022-02-11

- Fix snippets not working. Thank you [m-bilgi](https://github.com/zbecknell/asp-classic-support/issues/12)

## [0.4.0] - 2021-05-07

- Reconfigure extension to extend rather than replace the built-in HTML functionality.

## [0.3.0] - 2021-05-07

- Add settings to change or disable highlight colors for ASP regions.

## [0.2.1] - 2021-05-06

- Fixed miscalculated ASP regions.

## [0.2.0] - 2021-04-23

- Cleanup and improvements.

## [0.1.1] - 2021-04-15

- Fix for missing built-in functions and objects.

## [0.1.0] - 2021-04-15

- Initial pre-release.
