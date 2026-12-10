# Installation

> **In this page:**
> - How to install Rust using `rustup` on Linux, macOS, and Windows.
> - How to verify your installation and troubleshoot common issues.
> - How to update Rust, read local documentation, and download dependencies for offline use.

The first step is to install Rust. We will download Rust through a tool called `rustup`. 

`rustup` is a command-line tool that manages Rust versions and its tools. You will need an active internet connection to download it.

> **Note:** If you prefer not to use `rustup`, please check the [Other Rust Installation Methods page](https://forge.rust-lang.org/infra/other-installation-methods.html) for more options.

The steps below install the latest stable version of the Rust compiler. Rust guarantees stability, meaning code that compiles today will also compile with newer Rust versions. 

Error messages and warnings might improve in newer versions, but your code will continue to work as expected.

> ### Command Line Notation
>
> In this book, we show commands that you run in your terminal.
> - Lines starting with `$` are commands for you to type (do not type the `$` itself).
> - Lines without `$` show the output from the command.
> - PowerShell examples use `>` instead of `$`.

## Installing `rustup` on Linux or macOS

If you use Linux or macOS, open your terminal and run this command:

```console
$ curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```

This command downloads a script and installs `rustup`, which then installs the latest stable version of Rust. The system may ask for your password. 

If the installation succeeds, you will see this message:

```text
Rust is installed now. Great!
```

### The Linker Requirement

You also need a **linker**, which is a program that joins compiled Rust files together. Most computers already have one. 

If you get linker errors, install a C compiler (which includes a linker). A C compiler is also useful because some Rust packages depend on C code.

- **macOS:** Install a C compiler by running:
  ```console
  $ xcode-select --install
  ```
- **Linux:** Install GCC or Clang using your system's package manager (for example, `build-essential` on Ubuntu).

## Installing `rustup` on Windows

On Windows, go to the [Rust Installation Page](https://www.rust-lang.org/tools/install) and follow the instructions. 

During installation, you will be prompted to install Visual Studio. This provides the necessary linker and native libraries to compile programs. For more help, see the [Windows MSVC Guide](https://rust-lang.github.io/rustup/installation/windows-msvc.html).

The rest of this book uses commands that work in both `cmd.exe` and PowerShell. If there are differences, we will explain them.

## Troubleshooting Your Installation

To check if Rust is installed correctly, open your terminal and run:

```console
$ rustc --version
```

You should see the version number, commit hash, and date in this format:

```text
rustc x.y.z (abcabcabc yyyy-mm-dd)
```

If you see this, Rust is installed correctly! If you do not see it, check that Rust is added to your system's `%PATH%` variable.

- **Windows (CMD):**
  ```console
  > echo %PATH%
  ```
- **Windows (PowerShell):**
  ```powershell
  > echo $env:Path
  ```
- **Linux and macOS:**
  ```console
  $ echo $PATH
  ```

If Rust still does not work, visit the [Rust Community Page](https://www.rust-lang.org/community) to ask for help from other Rustaceans.

## Updating and Uninstalling Rust

Once Rust is installed via `rustup`, updating to a new version is simple. Run this command in your terminal:

```console
$ rustup update
```

To remove Rust and `rustup` from your computer, run:

```console
$ rustup self uninstall
```

<a id="local-documentation"></a>

## Reading Local Documentation

Rust includes a local copy of its documentation so you can read it offline. 

Run this command to open the documentation in your browser:

```console
$ rustup doc
```

Use this API documentation whenever you want to check how a standard library type or function works.

<a id="text-editors-and-integrated-development-environments"></a>

## Using Text Editors and IDEs

This book does not require any specific editor; almost any text editor will work. However, many text editors and Integrated Development Environments (IDEs) have built-in support for Rust. 

You can find a list of supported editors on the [Rust Tools Page](https://www.rust-lang.org/tools/install).

## Working Offline with This Book

Some examples in this book use packages beyond the standard library. To run them offline, you need an internet connection or pre-downloaded dependencies.

You can download and cache these dependencies ahead of time by running:

```console
$ cargo new get-dependencies
$ cd get-dependencies
$ cargo add rand@0.10.1 trpl@0.2.0
```

This caches the required packages so you do not need internet access later. You can safely delete the `get-dependencies` folder after running this command. 

Once cached, you can use the `--offline` flag with any `cargo` command in the book.

[otherinstall]: https://forge.rust-lang.org/infra/other-installation-methods.html
[install]: https://www.rust-lang.org/tools/install
[msvc]: https://rust-lang.github.io/rustup/installation/windows-msvc.html
[community]: https://www.rust-lang.org/community
[tools]: https://www.rust-lang.org/tools
