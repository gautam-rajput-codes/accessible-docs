<!-- Old headings. Do not remove or links may break. -->

<a id="installing-binaries-from-cratesio-with-cargo-install"></a>

# Installing Binaries with `cargo install`

> **In this page:**
> - Learn how to use `cargo install` to download and run binary tools from crates.io.
> - Understand the difference between library targets and binary targets.
> - Find out where binary files are stored and how to ensure they are in your `$PATH`.

The `cargo install` command lets you install and use binary crates on your computer. 

This command is not meant to replace your operating system's package manager. Instead, it is a convenient way for Rust developers to install developer tools that other people have shared on [crates.io](https://crates.io/)<!-- ignore -->.

You can only install packages that include **binary targets**. 
- A *binary target* is a runnable program. It is created if the crate has a `src/main.rs` file or another file specified as a binary.
- This is different from a *library target*, which cannot run on its own but is meant to be included inside other programs.

Usually, a crate's README file tells you whether the crate is a library, has a binary target, or both.

## Where Installed Binaries Are Stored

All binaries installed with `cargo install` are stored in your installation root's `bin` folder. 

If you installed Rust using `rustup.rs` with default settings, this directory is:
`$HOME/.cargo/bin`

To run the programs you install with `cargo install`, make sure this directory is included in your system's `$PATH` environment variable.

## Example: Installing Ripgrep

For example, in Chapter 12, we talked about a Rust version of the `grep` tool called `ripgrep` for searching files. 

To install `ripgrep`, run this command:

```console
$ cargo install ripgrep
    Updating crates.io index
  Downloaded ripgrep v14.1.1
  Downloaded 1 crate (213.6 KB) in 0.40s
  Installing ripgrep v14.1.1
--snip--
   Compiling grep v0.3.2
    Finished `release` profile [optimized + debuginfo] target(s) in 6.73s
  Installing ~/.cargo/bin/rg
   Installed package `ripgrep v14.1.1` (executable `rg`)
```

The second-to-last line of the output shows the location and name of the installed binary. For `ripgrep`, the executable is named `rg`.

As long as the installation directory is in your `$PATH`, you can run `rg --help` to start using this fast tool for searching files!
