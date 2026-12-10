# D - Useful Development Tools

> **In this page:**
> - Format your code automatically using `rustfmt`.
> - Fix compiler warnings automatically using `rustfix`.
> - Catch common mistakes and improve your code using Clippy.
> - Set up IDE support and features using `rust-analyzer`.

The Rust project provides several helpful tools to make development easier. This appendix covers automatic code formatting, quick warning fixes, a code linter, and IDE integration.

## Automatic Formatting with `rustfmt`

The `rustfmt` tool reformats your code to match the standard Rust community style. Many collaborative projects use `rustfmt` so team members do not argue about code styles. Everyone simply formats their code using the tool.

Rust installations include `rustfmt` by default. You should already have `rustfmt` and `cargo-fmt` on your system. 

- `rustfmt` gives you fine-grained control over individual files.
- `cargo-fmt` understands the conventions of projects that use Cargo.

To format any Cargo project, enter the following command:

```console
$ cargo fmt
```

Running this command reformats all the Rust code in the current crate. This changes only the code style, not how the code behaves. For more information, see the [rustfmt documentation][rustfmt].

## Fix Your Code with `rustfix`

The `rustfix` tool is included with Rust installations. It can automatically fix compiler warnings that have a clear, straightforward solution. 

You have likely seen compiler warnings before. For example, consider this code:

**src/main.rs:**
```rust
fn main() {
    let mut x = 42;
    println!("{x}");
}
```

Here, we define the variable `x` as mutable (`mut`), but we never actually change its value. Rust warns us about this:

```console
$ cargo build
   Compiling myprogram v0.1.0 (file:///projects/myprogram)
warning: variable does not need to be mutable
  --> src/main.rs:2:9
   |
2 |     let mut x = 0;
   |         ----^
   |         |
   |         help: remove this `mut`
   |
   = note: `#[warn(unused_mut)]` on by default
```

The warning suggests that we remove the `mut` keyword. We can apply that suggestion automatically by running the `cargo fix` command:

```console
$ cargo fix
    Checking myprogram v0.1.0 (file:///projects/myprogram)
      Fixing src/main.rs (1 fix)
    Finished dev [unoptimized + debuginfo] target(s) in 0.59s
```

When we look at *src/main.rs* again, `cargo fix` has updated the code:

**src/main.rs:**
```rust
fn main() {
    let x = 42;
    println!("{x}");
}
```

The variable `x` is now immutable, and the warning no longer appears.

You can also use `cargo fix` to transition your code between different Rust editions. Editions are covered in [Appendix E][editions].

## More Lints with Clippy

The Clippy tool is a collection of lints (a linter) that analyzes your code. It helps you catch common mistakes and write better Rust code. Clippy is included with standard Rust installations.

To run Clippy on any Cargo project, enter the following:

```console
$ cargo clippy
```

For example, suppose you write a program that uses an approximation of a mathematical constant, like pi:

**src/main.rs:**
```rust
fn main() {
    let x = 3.1415;
    let r = 8.0;
    println!("the area of the circle is {}", x * r * r);
}
```

Running `cargo clippy` on this project results in this error:

```text
error: approximate value of `f{32, 64}::consts::PI` found
 --> src/main.rs:2:13
  |
2 |     let x = 3.1415;
  |             ^^^^^^
  |
  = note: `#[deny(clippy::approx_constant)]` on by default
  = help: consider using the constant directly
  = help: for further information visit https://rust-lang.github.io/rust-clippy/master/index.html#approx_constant
```

This error lets you know that Rust already provides a more precise `PI` constant. Your program is more correct if you use the built-in constant. You would then update your code to use the `PI` constant.

The following corrected code does not produce any errors or warnings from Clippy:

**src/main.rs:**
```rust
fn main() {
    let x = std::f64::consts::PI;
    let r = 8.0;
    println!("the area of the circle is {}", x * r * r);
}
```

For more information on Clippy, see the [Clippy documentation][clippy].

## IDE Integration Using `rust-analyzer`

To help with IDE integration, the Rust community recommends using [`rust-analyzer`][rust-analyzer]. 

`rust-analyzer` is a set of compiler-centric utilities that use the [Language Server Protocol][lsp]. This protocol is a standard specification that allows IDEs and programming languages to communicate with each other. Different editors can use `rust-analyzer`, such as the [Rust analyzer plugin for Visual Studio Code][vscode].

Visit the `rust-analyzer` project [home page][rust-analyzer] for installation instructions, then install the language server support in your editor. Your IDE will gain helpful features like autocompletion, jump-to-definition, and inline error checking.

[rustfmt]: https://github.com/rust-lang/rustfmt
[editions]: appendix-05-editions.md
[clippy]: https://github.com/rust-lang/rust-clippy
[rust-analyzer]: https://rust-analyzer.github.io
[lsp]: http://langserver.org/
[vscode]: https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer
