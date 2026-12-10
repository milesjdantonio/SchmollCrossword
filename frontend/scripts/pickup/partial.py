import json,sys
S=sys.argv[1]
w=[("snow","The Yeti","Glacier"),("rain","Thunderhead","Eye of the Page"),("sky","Sir Squall","Scattered Leaves"),("desert","The Sphinx","The Buried Half"),("carnival","The Ringmaster","Under the Big Top"),("arcade","Glitch","Continue?")]
json.dump({"fps":15,"seconds":27,"clips":[{"world":a,"boss":b,"name":c,"called":True} for a,b,c in w]},open(S+"/video/ultimates.json","w"))
