<!-- Old headings. Do not remove or links may break. -->

<a id="managing-growing-projects-with-packages-crates-and-modules"></a>

# Packages, Crates, and Modules

> **In this page:**
> - Learn how Rust organizes code using packages, crates, and modules as projects grow.
> - Understand how to control public versus private code and manage names in scope.

As your Rust programs grow larger, organizing your code becomes very important. Grouping related features helps you easily find where code lives and where to make changes.

## Why Code Organization Matters

The programs we wrote so far lived in a single module inside one file. As projects grow, you should split your code into multiple modules and files. 

- **Packages** can contain multiple binary crates and optionally one library crate.
- As a package grows, you can move parts into separate crates that become external dependencies.
- Very large projects that share packages use Cargo workspaces (which we will cover in Chapter 14).

We will also learn about **encapsulation**. Encapsulation lets other code use your functions through a public interface without needing to know how the inner details work. You decide which parts are public and which parts are private. This helps you keep fewer details in your head at once.

## What is Scope?

Scope is the context where your code is written. It defines which names are currently available. 

When you read or write code, you and the Rust compiler need to know what a specific name means (whether it is a variable, function, struct, enum, module, or constant). You can control scopes and prevent naming conflicts.

## The Rust Module System

Rust provides several features to help you manage code organization, visibility, and scope. Together, these are called the **module system**:

* **Packages**: A Cargo feature that lets you build, test, and share crates.
* **Crates**: A tree of modules that produces a library or an executable program.
* **Modules and use**: Let you control how paths are organized, scoped, and shared.
* **Paths**: A way of naming items, such as structs, functions, or modules.

In this chapter, we will cover all these features and how they work together. By the end, you will understand the module system completely!

[workspaces]: ch14-03-cargo-workspaces.html
