# Introduction

> **In this page:**
> - What Rust is and why it balances high-level ergonomics with low-level control.
> - Who Rust and this book are built for (teams, students, companies, and more).
> - How the chapters are structured and how to read the book, along with compiler error indicators (Ferris).

> Note: This edition of the book is the same as [The Rust Programming
> Language][nsprust] available in print and ebook format from [No Starch
> Press][nsp].

[nsprust]: https://nostarch.com/rust-programming-language-3rd-edition
[nsp]: https://nostarch.com/

Welcome to _The Rust Programming Language_, an introductory book about Rust.
The Rust programming language helps you write faster, more reliable software.

In programming, high-level ergonomics and low-level control are often hard to balance. 
Rust challenges that conflict. 
It balances powerful technical capacity with a great developer experience. 
Rust gives you the option to control low-level details, such as memory usage, without the traditional hassle.

## Who Rust Is For

Rust is ideal for many people and groups. Let’s look at the most important groups.

### Teams of Developers

Rust is a productive tool for teams of developers with different levels of systems programming knowledge. 
Low-level code often has subtle bugs. In most languages, these bugs are only caught through extensive testing and careful code review by experts. 

In Rust, the compiler acts as a gatekeeper. 
It refuses to compile code that contains these elusive bugs, including concurrency bugs. 
By working alongside the compiler, your team can focus on the program’s logic instead of chasing bugs.

Rust brings modern developer tools to systems programming:

- **Cargo:** The included dependency manager and build tool. It makes adding, compiling, and managing dependencies consistent across the Rust ecosystem.
- **rustfmt:** A formatting tool that ensures a consistent coding style across all developers.
- **Rust Language Server:** Powers IDE integration for code completion and inline error messages.

### Students

Rust is great for students and anyone learning systems concepts. 
Many people use Rust to learn topics like operating system development. 
The Rust community is welcoming and happy to answer questions. 
Through books like this one, the Rust teams want to make systems concepts accessible to everyone, especially beginners.

### Companies

Hundreds of companies use Rust in production. They use it for:
- Command-line tools
- Web services
- DevOps tooling
- Embedded devices
- Audio and video analysis and transcoding
- Cryptocurrencies
- Bioinformatics
- Search engines
- Internet of Things (IoT) applications
- Machine learning
- Major parts of the Firefox web browser

### Open Source Developers

Rust is for people who want to help build the Rust language, its community, developer tools, and libraries. Contributions are always welcome.

### People Who Value Speed and Stability

Rust is for anyone who wants speed and stability. 
Here, "speed" means how fast Rust code runs and how quickly you can write programs. 
The Rust compiler checks your code to ensure stability when you add features or refactor. 
This prevents the brittle legacy code found in other languages that makes developers afraid to make changes. 

Rust strives for **zero-cost abstractions**. 
These are higher-level features that compile down to low-level code that is just as fast as code written by hand. 
Rust makes safe code fast code.

Rust aims to eliminate old trade-offs by providing safety and productivity, speed and ergonomics together.

## Who This Book Is For

This book assumes you have written code in another programming language. 
It does not assume which language you know. 
We try to make the material accessible to people from many backgrounds. 

We do not spend much time explaining what programming is or how to think about it. 
If you are completely new to programming, you should start with a book dedicated to absolute beginners.

## How to Use This Book

In general, read this book in sequence from front to back. 
Later chapters build on concepts from earlier chapters. 

There are two main kinds of chapters:
1. **Concept chapters:** You learn a specific aspect of Rust.
2. **Project chapters:** We build small programs together to apply what you have learned. Chapters 2, 12, and 21 are project chapters. The rest are concept chapters.

Here is a quick overview of what each chapter covers:

- **Chapter 1:** Explains how to install Rust, write a "Hello, world!" program, and use Cargo.
- **Chapter 2:** A hands-on introduction where you build a number-guessing game. If you want to dive straight into writing code, start here. If you prefer learning every detail first, you can skip to Chapter 3 and return to Chapter 2 later.
- **Chapter 3:** Covers Rust features that resemble other programming languages.
- **Chapter 4:** Explains Rust’s ownership system.
- **Chapter 5:** Discusses structs and methods.
- **Chapter 6:** Covers enums, `match` expressions, and `if let` and `let...else` control flow.
- **Chapter 7:** Explains the module system and privacy rules for organizing code and APIs.
- **Chapter 8:** Covers common collection data structures: vectors, strings, and hash maps.
- **Chapter 9:** Explores error-handling philosophy and techniques.
- **Chapter 10:** Explores generics, traits, and lifetimes for reusable code.
- **Chapter 11:** Focuses on testing to ensure your program logic is correct.
- **Chapter 12:** Builds a subset of the `grep` command-line tool.
- **Chapter 13:** Explores closures and iterators from functional programming.
- **Chapter 14:** Examines Cargo in depth and covers best practices for sharing libraries.
- **Chapter 15:** Discusses smart pointers and their traits.
- **Chapter 16:** Walks through concurrent programming and multi-threaded models.
- **Chapter 17:** Explores async and await syntax, tasks, futures, and streams.
- **Chapter 18:** Compares Rust idioms to object-oriented programming principles.
- **Chapter 19:** Acts as a reference for patterns and pattern matching.
- **Chapter 20:** Covers advanced topics like unsafe Rust, macros, lifetimes, traits, and closures.
- **Chapter 21:** Completes a project to build a low-level multithreaded web server.

### Appendixes

The appendixes provide reference information:
- **Appendix A:** Rust keywords
- **Appendix B:** Operators and symbols
- **Appendix C:** Derivable traits from the standard library
- **Appendix D:** Development tools
- **Appendix E:** Rust editions
- **Appendix F:** Book translations
- **Appendix G:** How Rust is made and nightly Rust

You can read in any order you like. If you skip ahead and feel confused, you can always jump back.

## Understanding Compiler Errors and Ferris

Learning to read compiler error messages is an important part of learning Rust. 
The error messages guide you toward working code. 
Throughout this book, we include examples that do not compile, along with the error messages the compiler shows. 

If you copy and run a random example, it might not compile. 
Always read the surrounding text to see if an example is intentionally written to fail. 
We usually guide you to the correct version right after.

To help you, **Ferris** the crab appears alongside code snippets to explain their status:

| Ferris | Meaning |
| ------ | ------- |
| <img src="img/ferris/does_not_compile.svg" class="ferris-explain" alt="Ferris with a question mark"/> | This code does not compile! |
| <img src="img/ferris/panics.svg" class="ferris-explain" alt="Ferris throwing up their hands"/> | This code panics! |
| <img src="img/ferris/not_desired_behavior.svg" class="ferris-explain" alt="Ferris with one claw up, shrugging"/> | This code does not produce the desired behavior. |

## Source Code

The source files for this book are available on [GitHub][book].

[book]: https://github.com/rust-lang/book/tree/main/src
