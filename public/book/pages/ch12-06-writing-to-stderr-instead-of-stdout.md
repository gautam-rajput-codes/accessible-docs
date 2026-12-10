<!-- Old headings. Do not remove or links may break. -->

<a id="writing-error-messages-to-standard-error-instead-of-standard-output"></a>

# Redirecting Errors to Standard Error

> **In this page:**
> - Learn the difference between standard output (`stdout`) and standard error (`stderr`).
> - Discover how redirecting output to a file works in the terminal.
> - Use the `eprintln!` macro to send error messages to `stderr`.

Right now, our program uses the `println!` macro to print all output to the terminal. 

Most terminals have two separate output streams:
- **Standard output (`stdout`)**: Used for general information and successful results.
- **Standard error (`stderr`)**: Used specifically for error messages.

This separation lets users save a program's successful output into a file while still viewing error messages directly on the screen.

The `println!` macro only writes to standard output (`stdout`). To send messages to standard error (`stderr`), we need a different tool.

## Checking Where Errors Are Written

Let's test where `minigrep` currently sends its output and errors. 

We can do this by redirecting standard output to a file while intentionally causing an error. 
Because we will not redirect standard error, any messages sent to `stderr` will still appear on our screen.

Command-line programs should always send error messages to `stderr`. That way, users can see errors on their screen even if they redirect standard output to a file. 

Right now, our program behaves incorrectly: it saves error messages into the output file instead of showing them on the screen!

To see this behavior, run the program with `>` followed by a file named `output.txt`. We will not pass any required arguments, which will cause an error:

```console
$ cargo run > output.txt
```

The `>` symbol tells the shell to write everything sent to standard output into `output.txt` instead of displaying it on the screen. 

Because we did not see the error message on the screen, it ended up inside the file. If we check `output.txt`, we find:

```text
Problem parsing arguments: not enough arguments
```

Our error message went straight to standard output (`stdout`). 

Error messages belong on standard error (`stderr`) so that output files only contain successful data. Let's fix this.

## Printing Errors to Standard Error

We can change how error messages are printed using **Listing 12-24**. 

Because of our earlier refactoring, all the code that prints error messages is located in the `main` function. 

The standard library provides the `eprintln!` macro, which prints directly to the standard error stream (`stderr`). 

We will replace `println!` with `eprintln!` in the two places where our program handles errors.

**Listing 12-24 (src/main.rs):** *Writing error messages to standard error instead of standard output using `eprintln!`*

```rust
*Note: This example is marked as `ignore` because it is part of a larger program and requires full context to compile on its own.*

fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::build(&args).unwrap_or_else(|err| {
        eprintln!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    if let Err(e) = run(config) {
        eprintln!("Application error: {e}");
        process::exit(1);
    }
}
```

Now, let's run the program again without any arguments, while redirecting standard output to `output.txt`:

```console
$ cargo run > output.txt
Problem parsing arguments: not enough arguments
```

Now, the error message appears on the screen, and `output.txt` is completely empty. This is the correct behavior for a command-line program.

Next, let's run the program with valid arguments while still redirecting standard output to a file:

```console
$ cargo run -- to poem.txt > output.txt
```

We will not see any output in the terminal. Instead, `output.txt` will contain our search results:

<span class="filename">Filename: output.txt</span>

```text
Are you nobody, too?
How dreary to be somebody!
```

This test proves that our program now correctly uses standard output (`stdout`) for successful results and standard error (`stderr`) for error messages.

## Summary

This chapter reviewed the major concepts you have learned so far and showed how to perform common I/O operations in Rust. 

By using command-line arguments, files, environment variables, and the `eprintln!` macro for errors, you are now ready to build robust command-line applications. 

Combined with earlier chapters, your code is now well-organized, uses proper data structures, handles errors gracefully, and is well-tested.

Next, we will explore Rust features inspired by functional programming languages: **closures** and **iterators**.
