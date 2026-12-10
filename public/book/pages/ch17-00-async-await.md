# Fundamentals of Asynchronous Programming: Async, Await, Futures, and Streams

> **In this page:**
> - Learn how asynchronous programming helps your programs handle waiting operations efficiently.
> - Understand the precise differences between concurrency and parallelism.
> - Explore how Rust uses `async`, `await`, futures, and runtimes to manage asynchronous tasks.

Many computer operations take time to finish. While waiting, we want our programs to do other work. Modern computers use two techniques for this: parallelism and concurrency. Usually, programs are written in a straight, linear line. However, we want functions to pause when waiting, letting other code run. We do not want to map out every single execution order in advance. _Asynchronous programming_ is a tool that lets us write code with pausing points and future results. It handles the coordination details for us.

Chapter 16 showed how to use threads for parallelism and concurrency. This chapter introduces a different approach: Rust's futures, streams, and `async`/`await` syntax. These features let us write asynchronous operations. We also use third-party crates called _runtimes_ to manage and run these asynchronous tasks.

Consider an example. Imagine exporting a family celebration video, which takes minutes or hours. The export uses all available CPU and GPU power. If your computer had only one CPU core and ran the export _synchronously_ without pausing, you could do nothing else while it ran. That would be frustrating! Fortunately, your computer’s operating system pauses the export in the background so you can do other work.

Next, imagine downloading a shared video. This also takes time, but uses less CPU power. Instead, the CPU waits for data to arrive over the network. Network data arrives piece by piece, and large files take seconds to load. To a modern processor performing billions of operations per second, a few seconds is a very long time. Once again, your operating system interrupts the program so the CPU can do other work while waiting for network data.

The video export is a _CPU-bound_ (or compute-bound) operation. It is limited by CPU or GPU processing speed. The video download is an _I/O-bound_ operation. It is limited by input and output speed, such as how fast data travels across the network.

In both examples, operating system interrupts create concurrency. However, this concurrency only happens at the whole-program level—the OS pauses one program to let another run. Because we understand our own code better than the OS does, we can spot smaller opportunities for concurrency that the OS misses.

For instance, suppose we build a file download manager. Starting one download should not freeze the user interface (UI), and users should be able to start multiple downloads at the same time. However, many operating system network APIs are _blocking_. They halt program progress until data is fully ready.

> [!NOTE]
> Most function calls work this way. However, the term _blocking_ specifically describes calls interacting with files, networks, or computer resources. These are the exact cases where non-blocking operations help a program.

We could avoid blocking our main thread by creating a separate thread for each download. But using too many threads consumes too many system resources. Instead, it is better if network calls do not block. We can define multiple tasks and let a runtime choose the best order to run them.

Rust's _async_ (short for asynchronous) abstraction gives us exactly this capability. In this chapter, you will learn:
- How to use Rust's `async` and `await` syntax and run async functions with a runtime.
- How to use the async model to solve challenges from Chapter 16.
- How multithreading and async work together as complementary solutions.

Before exploring async in practice, let's look closely at the differences between parallelism and concurrency.

## Parallelism and Concurrency

Up to now, we treated parallelism and concurrency as interchangeable terms. Now we need to distinguish them precisely because these differences affect how we write code.

Think about how a team splits up work on a software project. You can assign multiple tasks to one person, give each person one task, or mix both approaches.

When one person works on multiple tasks before finishing any of them, that is _concurrency_. This is like having two coding projects open on your computer. When you get stuck on one, you switch to the other. Because you are one person, you cannot advance both tasks at the exact same moment. Instead, you multitask by switching back and forth (see Figure 17-1).

![A diagram with stacked boxes labeled Task A and Task B, with diamonds in them representing subtasks. Arrows point from A1 to B1, B1 to A2, A2 to B2, B2 to A3, A3 to A4, and A4 to B3. The arrows between the subtasks cross the boxes between Task A and Task B.](img/trpl17-01.svg)

*Figure 17-1: A concurrent workflow, switching between Task A and Task B*

When a team splits tasks so that each person takes one task and works on it alone, that is _parallelism_. Every team member makes progress at the exact same time (see Figure 17-2).

![A diagram with stacked boxes labeled Task A and Task B, with diamonds in them representing subtasks. Arrows point from A1 to A2, A2 to A3, A3 to A4, B1 to B2, and B2 to B3. No arrows cross between the boxes for Task A and Task B.](img/trpl17-02.svg)

*Figure 17-2: A parallel workflow, where work happens on Task A and Task B independently*

In both workflows, tasks often require coordination. You might assume a task is completely independent, but it actually requires someone else to finish their task first. Some work happens in parallel, while other work is _serial_—it must happen in order, one task after another (see Figure 17-3).

![A diagram with stacked boxes labeled Task A and Task B, with diamonds in them representing subtasks. In Task A, arrows point from A1 to A2, from A2 to a pair of thick vertical lines like a “pause” symbol, and from that symbol to A3. In task B, arrows point from B1 to B2, from B2 to B3, from B3 to A3, and from B3 to B4.](img/trpl17-03.svg)

*Figure 17-3: A partially parallel workflow, where work happens on Task A and Task B independently until Task A3 is blocked on the results of Task B3.*

Similarly, one of your tasks might depend on another of your own tasks, turning concurrent work into serial work.

Parallelism and concurrency also intersect. If a coworker is waiting for you to finish a task, you focus on that task to unblock them. You can no longer work in parallel, nor can you multitask concurrently on your own projects.

Hardware and software operate on these same principles. A single-CPU computer can perform only one operation at a time, but it still achieves concurrency. Using threads, processes, and async, the computer pauses one activity, switches to another, and later returns to the first. On multi-core computers, tasks can also run in _parallel_. Different cores perform separate tasks at the exact same time.

In Rust, running async code usually happens concurrently. Depending on your hardware, operating system, and async runtime, that concurrency may also use parallelism underneath.

Now, let's dive into how async programming in Rust works.
