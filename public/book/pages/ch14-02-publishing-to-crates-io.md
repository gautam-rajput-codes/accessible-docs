# Publishing a Crate to Crates.io

> **In this page:**
> - Learn how to write helpful documentation comments and test them automatically with Cargo.
> - Use `pub use` to create a clean, user-friendly public API for your library.
> - Set up your crates.io account, add required metadata, and publish or yank your packages safely.

We have used packages from [crates.io](https://crates.io/) as dependencies in our projects. You can also share your own code with other people by publishing your own packages. The crate registry at [crates.io](https://crates.io/) distributes the source code of your packages, so it primarily hosts open-source code.

Rust and Cargo provide features to make your published package easier for people to find and use. We will explore these features first and then learn how to publish a package step by step.

---

## Making Useful Documentation Comments

Accurately documenting your packages helps other users know how and when to use them. Taking the time to write clear documentation is always worth the investment.

In Chapter 3, we discussed how to comment Rust code using two slashes (`//`). Rust also supports a special kind of comment called a **documentation comment** that generates HTML documentation. The generated HTML displays documentation for public items intended for programmers who want to *use* your crate, rather than how your crate is *implemented*.

Documentation comments use three slashes (`///`) instead of two. They support Markdown formatting. Place documentation comments directly before the item you are documenting.

**Listing 14-1 (src/lib.rs):** *A documentation comment for a function*

```rust
/// Adds one to the number given.
///
/// # Examples
///
/// ```
/// let arg = 5;
/// let answer = my_crate::add_one(arg);
///
/// assert_eq!(6, answer);
/// ```
pub fn add_one(x: i32) -> i32 {
    x + 1
}
```

*Note: This example uses doc-test attributes and does not need a full project setup to be understood.*

In this example, we describe what the `add_one` function does, start an `# Examples` section, and provide sample code demonstrating how to use the function.

### Generating HTML Documentation

You can generate HTML documentation from your documentation comments by running:

```console
$ cargo doc
```

This command runs the `rustdoc` tool and puts the generated HTML files into the `target/doc` directory.

To build and open your crate's documentation (plus all its dependencies) in your web browser automatically, run:

```console
$ cargo doc --open
```

If you navigate to the `add_one` function in your browser, you will see how the documentation renders, as shown in Figure 14-1.

![Rendered HTML documentation for the add_one function of my_crate](img/trpl14-01.png)

*Figure 14-1: The HTML documentation for the add_one function*

### Commonly Used Sections in Documentation

We used the `# Examples` heading in Listing 14-1 to create an "Examples" section. Here are other standard sections crate authors frequently include:

- **Panics:** Scenarios where the documented function might panic. Callers who want to avoid panics can check these conditions before calling the function.
- **Errors:** If a function returns a `Result`, describing possible errors and their causes helps callers handle errors correctly.
- **Safety:** If a function is `unsafe` to call (covered in Chapter 20), explain why it is unsafe and list the invariants callers must uphold.

Most documentation comments do not need every section, but this checklist helps you cover the details users care about most.

### Testing Documentation Comments

Adding example code blocks in your documentation comments has a major bonus: running `cargo test` executes your documentation code examples as tests!

This ensures your examples stay accurate even when your code changes. If we run `cargo test` for the `add_one` function from Listing 14-1, the test output includes a doc-tests section:

```text
   Doc-tests my_crate

running 1 test
test src/lib.rs - add_one (line 5) ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.27s
```

If you change the code or the example so that they fall out of sync (causing an `assert_eq!` panic), `cargo test` will catch the failure immediately.

---

## Documenting Contained Items with `//!`

While `///` documents the item *following* the comment, `//!` adds documentation to the item that *contains* the comment. 

We typically place these comments at the crate root (`src/lib.rs` by convention) or inside modules to document the entire crate or module.

For example, to describe the `my_crate` crate as a whole, add `//!` comments at the top of `src/lib.rs`, as shown in Listing 14-2.

**Listing 14-2 (src/lib.rs):** *The documentation for the my_crate crate as a whole*

```rust
//! # My Crate
//!
//! `my_crate` is a collection of utilities to make performing certain
//! calculations more convenient.

/// Adds one to the number given.
// --snip--
```

Because these comments start with `//!`, they describe the file itself (`src/lib.rs`) rather than the code below them. When you run `cargo doc --open`, these comments appear on the front page of your crate's documentation, as shown in Figure 14-2.

![Rendered HTML documentation with a comment for the crate as a whole](img/trpl14-02.png)

*Figure 14-2: The rendered documentation for `my_crate`, including the comment describing the crate as a whole*

---

## Exporting a Convenient Public API with `pub use`

When publishing a crate, the structure of your public API is crucial. Users are unfamiliar with your internal module hierarchy and might struggle to find types if they are nested too deeply.

In Chapter 7, we learned how to make items public using `pub` and bring them into scope using `use`. However, an internal module structure that makes sense during development might be inconvenient for library users. For example, users might prefer writing `use my_crate::UsefulType;` instead of a long path like `use my_crate::some_module::another_module::UsefulType;`.

You do not need to change your internal folder structure. Instead, you can re-export items using `pub use` to present a clean public API. **Re-exporting** makes a public item available in a new location, as if it were defined there originally.

### Example: The `art` Library

Suppose we have an `art` library with two modules: `kinds` (containing `PrimaryColor` and `SecondaryColor`) and `utils` (containing a `mix` function), as shown in Listing 14-3.

**Listing 14-3 (src/lib.rs):** *An art library with items organized into kinds and utils modules*

```rust
//! # Art
//!
//! A library for modeling artistic concepts.

pub mod kinds {
    /// The primary colors according to the RYB color model.
    pub enum PrimaryColor {
        Red,
        Yellow,
        Blue,
    }

    /// The secondary colors according to the RYB color model.
    pub enum SecondaryColor {
        Orange,
        Green,
        Purple,
    }
}

pub mod utils {
    use crate::kinds::*;

    /// Combines two primary colors in equal amounts to create
    /// a secondary color.
    pub fn mix(c1: PrimaryColor, c2: PrimaryColor) -> SecondaryColor {
        // --snip--
    }
}
```

Figure 14-3 shows the generated documentation front page for this crate.

![Rendered documentation for the art crate that lists the kinds and utils modules](img/trpl14-03.png)

*Figure 14-3: The front page of the documentation for `art` that lists the `kinds` and `utils` modules*

Notice that `PrimaryColor`, `SecondaryColor`, and `mix` are not listed directly on the front page; users must click into the `kinds` and `utils` modules.

A dependent crate would need import statements matching that internal structure, as shown in Listing 14-4.

**Listing 14-4 (src/main.rs):** *A crate using the art crate’s items with its internal structure exported*

```rust
use art::kinds::PrimaryColor;
use art::utils::mix;

fn main() {
    let red = PrimaryColor::Red;
    let yellow = PrimaryColor::Yellow;
    mix(red, yellow);
}
```

### Simplifying the API with `pub use`

To make these items easier to find without changing our internal files, we can add `pub use` statements at the crate root, as shown in Listing 14-5.

**Listing 14-5 (src/lib.rs):** *Adding `pub use` statements to re-export items*

```rust
//! # Art
//!
//! A library for modeling artistic concepts.

pub use self::kinds::PrimaryColor;
pub use self::kinds::SecondaryColor;
pub use self::utils::mix;

pub mod kinds {
    // --snip--
}

pub mod utils {
    // --snip--
}
```

The generated documentation will now list and link the re-exported items directly on the front page, as shown in Figure 14-4.

![Rendered documentation for the art crate with the re-exports on the front page](img/trpl14-04.png)

*Figure 14-4: The front page of the documentation for `art` that lists the re-exports*

Users can still use the internal module structure (Listing 14-4) or the simplified top-level structure (Listing 14-6).

**Listing 14-6 (src/main.rs):** *A program using the re-exported items from the `art` crate*

```rust
use art::PrimaryColor;
use art::mix;

fn main() {
    // --snip--
}
```

Using `pub use` gives you complete freedom to organize your code internally while presenting a clean, flat API to your users.

---

## Setting Up a Crates.io Account

Before publishing any crates, you must set up an account on [crates.io](https://crates.io/) and get an API token:

1. Visit [crates.io](https://crates.io/) and log in using your GitHub account.
2. Go to your account settings at [https://crates.io/me/](https://crates.io/me/) to retrieve your API key.
3. In your terminal, run the `cargo login` command and paste your token when prompted:

```console
$ cargo login
abcdefghijklmnopqrstuvwxyz012345
```

Cargo stores your API token locally in `~/.cargo/credentials.toml`. Keep this token secret! If your token is ever exposed, revoke it immediately on crates.io and generate a new one.

---

## Adding Metadata to a New Crate

Before publishing, you must add metadata to the `[package]` section of your crate's `Cargo.toml` file.

### Choosing a Unique Crate Name

Crate names on crates.io are allocated on a first-come, first-served basis. Once a name is taken, no one else can publish a crate with that name. Search crates.io beforehand to ensure your desired name is available. 

Update the `name` field in `Cargo.toml`:

**Filename: Cargo.toml**

```toml
[package]
name = "guessing_game"
```

### Adding Required Metadata (`description` and `license`)

If you run `cargo publish` without a description and license, Cargo will warn you and fail with an error:

```console
error: failed to publish to registry at https://crates.io

Caused by:
  the remote server responded with an error (status 400 Bad Request): missing or empty metadata fields: description, license.
```

To fix this, add a brief description and a license identifier in `Cargo.toml`. You can find valid license identifiers on the [Software Package Data Exchange (SPDX)](https://spdx.org/licenses/) website (such as `MIT` or `MIT OR Apache-2.0`).

**Filename: Cargo.toml**

```toml
[package]
name = "guessing_game"
version = "0.1.0"
edition = "2024"
description = "A fun game where you guess what number the computer has chosen."
license = "MIT OR Apache-2.0"

[dependencies]
```

---

## Publishing to Crates.io

Once you have created an account, saved your API token, chosen a unique name, and added the required metadata, you are ready to publish!

> [!IMPORTANT]
> **Publishing is permanent!** Published versions can never be overwritten, and code cannot be deleted. This ensures that projects depending on your crate will continue to build successfully in the future. However, you can publish as many new versions as you like.

Run `cargo publish` in your project directory:

```console
$ cargo publish
    Updating crates.io index
   Packaging guessing_game v0.1.0 (file:///projects/guessing_game)
    Packaged 6 files, 1.2KiB (895.0B compressed)
   Verifying guessing_game v0.1.0 (file:///projects/guessing_game)
    Compiling guessing_game v0.1.0
    Finished `dev` profile target(s) in 0.19s
   Uploading guessing_game v0.1.0 (file:///projects/guessing_game)
    Uploaded guessing_game v0.1.0 to registry `crates-io`
   Published guessing_game v0.1.0 at registry `crates-io`
```

Congratulations! Your code is now shared with the Rust community, and anyone can add your crate as a dependency.

---

## Publishing a New Version of an Existing Crate

When you make changes to your crate and want to release an update:

1. Update the `version` number in your `Cargo.toml` file following [Semantic Versioning (SemVer)](https://semver.org/) rules.
2. Run `cargo publish` again to upload the new version.

---

## Deprecating Versions with `cargo yank`

Although you cannot delete previous versions of a crate from crates.io, you can **yank** a version if it has a bug or issue. 

Yanking prevents *new* projects from depending on that version, while allowing *existing* projects with an existing `Cargo.lock` to continue compiling without breaking.

To yank a specific version, run:

```console
$ cargo yank --vers 1.0.1
    Updating crates.io index
        Yank guessing_game@1.0.1
```

You can undo a yank if needed by adding `--undo`:

```console
$ cargo yank --vers 1.0.1 --undo
    Updating crates.io index
       Unyank guessing_game@1.0.1
```

*Note: Yanking does not delete code or secrets. If you accidentally upload sensitive data, you must reset those credentials immediately.*
