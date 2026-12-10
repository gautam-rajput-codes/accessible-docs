# Comments

> **In this page:**
> - How to write single-line and multi-line comments in Rust.
> - Where to place comments in your code (on their own line or at the end of a line of code).
> - An introduction to documentation comments.

All programmers try to write easy-to-understand code. Sometimes, code needs extra explanation. 

Programmers write **comments** in their source code for this reason. The Rust compiler ignores comments. However, people reading your code will find them useful.

## Writing Comments

Here is a simple comment:

```rust
// hello, world
```

In Rust, a standard comment starts with two slashes (`//`). The comment runs until the end of the line. 

If your comment is longer than one line, put `//` at the start of every line. Here is an example:

```rust
// So we're doing something complicated here, long enough that we need
// multiple lines of comments to do it! Whew! Hopefully, this comment will
// explain what's going on.
```

## Where to Place Comments

You can place comments at the end of a line of code:

**Filename: src/main.rs**

```rust
fn main() {
    let lucky_number = 7; // I'm feeling lucky today
}
```

However, you will often see comments placed on their own line right above the code they explain:

**Filename: src/main.rs**

```rust
fn main() {
    // I'm feeling lucky today
    let lucky_number = 7;
}
```

## Documentation Comments

Rust also has another type of comment called **documentation comments**. 

We will discuss documentation comments in the [“Publishing a Crate to Crates.io”][publishing] section of Chapter 14.

[publishing]: ch14-02-publishing-to-crates-io.html
