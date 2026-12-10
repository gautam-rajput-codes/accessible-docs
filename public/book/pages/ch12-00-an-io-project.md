# An I/O Project: Building a Command Line Program

> **In this page:**
> - Building a command-line search tool (`grep`) to practice Rust concepts.
> - Learning how to work with files, command-line arguments, environment variables, and error streams (`stderr` vs `stdout`).
> - Reviewing previous concepts like vectors, error handling, traits, lifetimes, and writing tests.

This chapter helps you practice skills you have already learned. It also introduces a few new standard library features. We will build a command line tool that interacts with files and command line inputs and outputs.

## Why Build a Command Line Tool in Rust?

Rust is an ideal language for creating command line tools. It offers:
- High speed
- Memory safety
- Single binary output
- Cross-platform support

For our project, we will create our own simple version of `grep` (**g**lobally search a **r**egular **e**xpression and **p**rint).

### What `grep` Does

In its simplest use case, `grep` searches a specific file for a specific text string. 
To do this, `grep` takes two arguments:
1. A file path
2. A search string

It reads the file, finds lines containing the search string, and prints those lines.

## What You Will Learn in This Project

Our command line tool will use standard terminal features:
- We will read environment variables to let users change how the tool behaves.
- We will print error messages to the standard error stream (`stderr`) instead of standard output (`stdout`). 
- Separating streams lets users redirect successful output to a file while still seeing error messages on their screen.

A Rust community member named Andrew Gallant created a fast, fully featured version of `grep` called `ripgrep`. Our version will be much simpler. However, building this project will give you the background knowledge you need to understand real-world projects like `ripgrep`.

## Rust Concepts Used in This Project

Our `grep` project combines many concepts you have learned so far:
- Organizing code ([Chapter 7][ch7]<!-- ignore -->)
- Using vectors and strings ([Chapter 8][ch8]<!-- ignore -->)
- Handling errors ([Chapter 9][ch9]<!-- ignore -->)
- Using traits and lifetimes where appropriate ([Chapter 10][ch10]<!-- ignore -->)
- Writing tests ([Chapter 11][ch11]<!-- ignore -->)

We will also briefly introduce closures, iterators, and trait objects. [Chapter 13][ch13]<!-- ignore --> and [Chapter 18][ch18]<!-- ignore --> will cover those topics in detail.

[ch7]: ch07-00-managing-growing-projects-with-packages-crates-and-modules.html
[ch8]: ch08-00-common-collections.html
[ch9]: ch09-00-error-handling.html
[ch10]: ch10-00-generics.html
[ch11]: ch11-00-testing.html
[ch13]: ch13-00-functional-features.html
[ch18]: ch18-00-oop.html
