
How not to use AI for writing prompt


Now days model are getting smarter and intelginet so mostly we using AI to write prompt for our usecase


let me share my exprenice that i have seen peopel writing prompt so i have been working on voiceagent for past 1 year so what they mostly do was they use claude or chatgpt etc and simply give one line or some context about the voice agent and ask to write the model will also write a prompt and give they copy that and paste and run the voiceagent and test it they see some issue again they type the prompt and ask to fix the AI have no ide where the promtp is runing what harness what the capbalee like example if we say want to ask talks slowly or want to give pause when talking if a person who understand hwo VA works know we cannot able to control those thing in prompt becasue .. aslo i ahve sepate guide for voiceagent if u intersted check out 

So what the common issut i noted was people work with two different context and where they itself have no idea how the system works as model also dont know so it keep writing the keep askign model to fix each thing the model keep append or add importnat critical etc.. to prompt at the end of one full run the prompt wil be mostly have the thing does it matter and more critical, improtatn and contrection sentence and other things 

So first as user we need to have clear understanding of the system how it works what the LLM can do and not able to control what we need to put and not and also understand the harness it running like we take we using 3rdparty serive for voieagnt 11labs, other understand how it works etc.. and if we running own verisoon build with livekit , pipecat etc.. understandf the sytem first 


once we have understand we need to give that context to model which we using instead of simple tellin one line or asking model to refer i think we need to come up with context promtp where we need to tell what the harness the promtp it going to run what it can do and what it cannot etc.. and then use AI to generarte the prompt such that it will be able to give correct 

common mistake i have seen when using ai was
- when ask to remove or update the promtp it remove on the prompt but also add histtory log like on th epromtp it will be like the section is removed there is no point of adding this
- add unwated and conflict instruction so when we keep giving issue after testing it will keep appending or modifiy where we get the conflict instruection like line 1 say one thing and line 40 say conflict to that
- We never read the prompt and trace during testing so what mostly do was ask to write promtp paste it test it and if it not behave tell the model to fix on prompt and keep repating this never spend time review the prompt it written, and trace what the actual content send to llm and how the user speak converted to text and send to llm the tools it has and description , and tool response it return etc. 
so they do without checking and findal the output will one huge prompt with lot of conflcit instruction, unhandled scenario etc..


how to use 
 as said above context and also ask the AI to reviw that any possieble scenrio we missing in prompt handling did we handle all kind of sitution etc.. ask them to gothought and review etc