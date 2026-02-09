import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Loader2, RotateCcw, CheckCircle2, XCircle, User, Clock, ImageIcon, Download } from "lucide-react";
import { toPng } from 'html-to-image'; // Importation pour la capture

import questionsData from "../data/camerounQuiz.json";

export default function QuizZ() {
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState("");
    const [score, setScore] = useState(0);
    const [isFinished, setIsFinished] = useState(false);
    const [loading, setLoading] = useState(true);
    const [timeLeft, setTimeLeft] = useState(15);

    const [playerName, setPlayerName] = useState("");
    const [isStartModalOpen, setIsStartModalOpen] = useState(true);
    const [userAnswers, setUserAnswers] = useState([]);
    const [showReview, setShowReview] = useState(false);

    const timerRef = useRef(null);
    const resultRef = useRef(null); // Référence pour la capture d'image

    useEffect(() => {
        const shuffled = [...questionsData].sort(() => Math.random() - 0.5).slice(0, 10);
        setQuestions(shuffled);
        setLoading(false);
    }, []);

    // Anti-rafraîchissement
    useEffect(() => {
        const handleBeforeUnload = (event) => {
            if (!isStartModalOpen && !isFinished) {
                event.preventDefault();
                event.returnValue = "Le quiz est en cours...";
                return event.returnValue;
            }
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isStartModalOpen, isFinished]);

    // Minuteur
    useEffect(() => {
        if (loading || isFinished || isStartModalOpen) return;
        if (timeLeft === 0) { handleNext(); return; }
        timerRef.current = setInterval(() => { setTimeLeft((prev) => prev - 1); }, 1000);
        return () => clearInterval(timerRef.current);
    }, [timeLeft, loading, isFinished, currentIndex, isStartModalOpen]);

    // Fonction pour capturer l'image
    const exportAsImage = async () => {
        if (resultRef.current === null) return;

        // On récupère l'élément qui scrolle à l'intérieur
        // Si tu as utilisé la classe "overflow-y-auto" sur la div des réponses
        const scrollElement = resultRef.current.querySelector('.overflow-y-auto');

        try {
            // Étape 1 : On retire temporairement les limites de scroll pour la capture
            const originalStyle = scrollElement ? scrollElement.style.cssText : "";
            if (scrollElement) {
                scrollElement.style.maxHeight = 'none';
                scrollElement.style.overflow = 'visible';
            }

            // Étape 2 : On capture
            const dataUrl = await toPng(resultRef.current, {
                cacheBust: true,
                backgroundColor: '#f8fafc',
                // On s'assure que la capture prend toute la largeur/hauteur du contenu réel
                width: resultRef.current.scrollWidth,
                height: resultRef.current.scrollHeight,
            });

            // Étape 3 : On remet le style d'origine (pour que l'interface ne bug pas après)
            if (scrollElement) {
                scrollElement.style.cssText = originalStyle;
            }

            // Étape 4 : Téléchargement
            const link = document.createElement('a');
            link.download = `quiz-complet-${playerName}.png`;
            link.href = dataUrl;
            link.click();

        } catch (err) {
            console.error('Erreur lors de la capture complète', err);
        }
    };

    const handleNext = () => {
        clearInterval(timerRef.current);
        const currentQuestion = questions[currentIndex];
        const isCorrect = selectedAnswer === currentQuestion.answer;
        setUserAnswers(prev => [...prev, {
            question: currentQuestion.question,
            userAnswer: selectedAnswer || "Temps écoulé",
            correctAnswer: currentQuestion.answer,
            isCorrect: isCorrect
        }]);
        if (isCorrect) setScore(prev => prev + 1);
        if (currentIndex + 1 < questions.length) {
            setCurrentIndex(prev => prev + 1);
            setSelectedAnswer("");
            setTimeLeft(15);
        } else { setIsFinished(true); }
    };

    const handleStart = (e) => {
        e.preventDefault();
        if (playerName.trim().length >= 3) setIsStartModalOpen(false);
    };

    if (loading) return <div className="flex justify-center items-center min-h-screen"><Loader2 className="animate-spin h-8 w-8 text-slate-400" /></div>;

    if (isFinished) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4">
                {/* On entoure ce qu'on veut capturer avec resultRef */}
                <div ref={resultRef} className="w-full max-w-2xl p-2 bg-slate-50 rounded-3xl">
                    <Card className="w-full border-none shadow-xl rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="bg-slate-900 text-white py-6 text-center">
                            <CardTitle className="text-2xl font-bold italic">Score de {playerName}</CardTitle>
                        </CardHeader>
                        <CardContent className="py-8 px-6">
                            {!showReview ? (
                                <div className="text-center space-y-6">
                                    <div className="space-y-1">
                                        <p className="text-xs text-slate-400 uppercase font-black tracking-widest">Résultat Final</p>
                                        <p className="text-7xl font-black text-slate-900 leading-none">{score}<span className="text-2xl text-slate-300">/{questions.length}</span></p>
                                    </div>
                                    <Button variant="outline" className="rounded-xl" onClick={() => setShowReview(true)}>
                                        Voir la correction détaillée
                                    </Button>
                                </div>
                            ) : (
                                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                                    {userAnswers.map((ans, idx) => (
                                        <div key={idx} className={`p-4 rounded-2xl border ${ans.isCorrect ? "border-green-100 bg-green-50/50" : "border-red-100 bg-red-50/50"}`}>
                                            <p className="font-bold text-slate-800 text-sm mb-2">{idx + 1}. {ans.question}</p>
                                            <div className="flex items-center gap-2 text-sm">
                                                {ans.isCorrect ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-600" />}
                                                <span className={ans.isCorrect ? "text-green-700" : "text-red-700"}>Choix : {ans.userAnswer}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Boutons d'action (hors capture) */}
                <div className="w-full max-w-2xl mt-6 space-y-3 px-2">
                    <Button className="w-full rounded-2xl h-12 bg-slate-900 text-white font-bold" onClick={() => window.location.reload()}>
                        <RotateCcw className="mr-2 h-4 w-4" /> Rejouer
                    </Button>

                    <Button variant="secondary" className="w-full rounded-2xl h-12 border-slate-200" onClick={exportAsImage}>
                        <ImageIcon className="mr-2 h-4 w-4" /> Capturer mes résultats
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4">
            <Dialog open={isStartModalOpen}>
                <DialogContent className="sm:max-w-md rounded-2xl">
                    <DialogHeader><DialogTitle className="text-xl font-bold">Prêt pour le défi ?</DialogTitle></DialogHeader>
                    <div className="py-4 space-y-4">
                        <p className="text-sm text-slate-500">Entrez votre prénom pour lancer le quiz.</p>
                        <Input placeholder="Votre prénom..." value={playerName} onChange={(e) => setPlayerName(e.target.value)} className="rounded-xl" />
                    </div>
                    <DialogFooter><Button onClick={handleStart} className="w-full bg-slate-900 rounded-xl h-11" disabled={playerName.trim().length < 3}>Commencer</Button></DialogFooter>
                </DialogContent>
            </Dialog>
            <div className="text-center space-y-1 pb-2">
                <h1 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">
                    Le Quiz d'<span className="text-green-600 font-extrabold italic underline decoration-red-500 underline-offset-4">OVERDOSE</span>
                </h1>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Culture • Histoire • Géographie</p>
            </div>
            <div className="w-full max-w-lg space-y-6">
                <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-slate-900 rounded-full flex items-center justify-center text-white"><User className="h-5 w-5" /></div>
                        <div><h3 className="text-lg font-bold text-slate-800 leading-none">{playerName || "Joueur"}</h3></div>
                    </div>
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border-2 font-bold ${timeLeft <= 5 ? "border-red-500 text-red-500 animate-pulse" : "border-slate-900 text-slate-900"}`}>
                        <Clock className="h-4 w-4" />{timeLeft}s
                    </div>
                </div>

                <Progress value={((currentIndex + 1) / questions.length) * 100} className="h-1.5 bg-white shadow-sm" />

                <Card className="border-none shadow-2xl rounded-[2rem] p-4 bg-white">
                    <CardHeader><CardTitle className="text-xl font-bold text-slate-800">{questions[currentIndex]?.question}</CardTitle></CardHeader>
                    <CardContent>
                        <RadioGroup value={selectedAnswer} onValueChange={setSelectedAnswer} className="space-y-4">
                            {questions[currentIndex]?.options.map((option, idx) => (
                                <div key={idx} className={`flex items-center p-4 border rounded-2xl cursor-pointer ${selectedAnswer === option ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900" : "border-slate-100"}`} onClick={() => setSelectedAnswer(option)}>
                                    <RadioGroupItem value={option} id={`opt-${idx}`} />
                                    <label htmlFor={`opt-${idx}`} className="flex-grow ml-4 cursor-pointer font-medium text-slate-700">{option}</label>
                                </div>
                            ))}
                        </RadioGroup>
                    </CardContent>
                    <CardFooter className="pt-6">
                        <Button className={`w-full h-12 rounded-2xl text-lg font-bold ${selectedAnswer ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400"}`} onClick={handleNext} disabled={!selectedAnswer}>
                            {currentIndex + 1 === questions.length ? "Résultats" : "Suivant"}
                        </Button>
                    </CardFooter>
                </Card>
            </div>

        </div>
    );
}